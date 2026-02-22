from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, UploadFile, File
from fastapi.responses import JSONResponse, StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import base64
import io
from PIL import Image
import requests
from emergentintegrations.llm.chat import LlmChat, UserMessage, FileContentWithMimeType
from emergentintegrations.llm.openai import OpenAISpeechToText

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

EMERGENT_LLM_KEY = os.getenv("EMERGENT_LLM_KEY", "")

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: EmailStr
    name: str
    picture: Optional[str] = None
    created_at: datetime

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime

class UserProfile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    age: Optional[int] = None
    height: Optional[float] = None
    weight: Optional[float] = None
    level: Optional[str] = None
    body_type: Optional[str] = None
    frequency: Optional[int] = None
    routine: Optional[str] = None
    body_photos: Optional[Dict[str, str]] = None
    posture_analysis: Optional[str] = None
    updated_at: datetime

class WorkoutPlan(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    plan: Dict[str, Any]
    periodization: str
    created_at: datetime

class DietPlan(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    diet: Dict[str, Any]
    options: List[Dict[str, Any]]
    water_intake: float
    created_at: datetime

class Goal(BaseModel):
    model_config = ConfigDict(extra="ignore")
    goal_id: str
    user_id: str
    title: str
    target: float
    current: float
    unit: str
    completed: bool = False
    created_at: datetime

class Walk(BaseModel):
    model_config = ConfigDict(extra="ignore")
    walk_id: str
    user_id: str
    distance_km: float
    time_minutes: int
    date: datetime

class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    message_id: str
    user_id: str
    session_id: str
    message: str
    role: str
    timestamp: datetime

async def get_current_user(request: Request) -> str:
    session_token = request.cookies.get("session_token")
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.replace("Bearer ", "")
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    return session_doc["user_id"]

@api_router.get("/")
async def root():
    return {"message": "Essência Fit API"}

@api_router.post("/auth/session")
async def create_session(request: Request, response: Response):
    body = await request.json()
    session_id = body.get("session_id")
    
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")
    
    try:
        headers = {"X-Session-ID": session_id}
        resp = requests.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers=headers,
            timeout=10
        )
        resp.raise_for_status()
        data = resp.json()
        
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        session_token = f"session_{uuid.uuid4().hex}"
        
        existing_user = await db.users.find_one({"email": data["email"]}, {"_id": 0})
        if existing_user:
            user_id = existing_user["user_id"]
            await db.users.update_one(
                {"user_id": user_id},
                {"$set": {
                    "name": data["name"],
                    "picture": data["picture"]
                }}
            )
        else:
            user_doc = {
                "user_id": user_id,
                "email": data["email"],
                "name": data["name"],
                "picture": data["picture"],
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.users.insert_one(user_doc)
        
        session_doc = {
            "user_id": user_id,
            "session_token": session_token,
            "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.user_sessions.insert_one(session_doc)
        
        response.set_cookie(
            key="session_token",
            value=session_token,
            httponly=True,
            secure=True,
            samesite="none",
            path="/",
            max_age=7*24*60*60
        )
        
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        return {"user": user, "session_token": session_token}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/auth/me")
async def get_me(user_id: str = Depends(get_current_user)):
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@api_router.post("/auth/logout")
async def logout(response: Response, user_id: str = Depends(get_current_user)):
    await db.user_sessions.delete_many({"user_id": user_id})
    response.delete_cookie("session_token", path="/")
    return {"message": "Logged out"}

@api_router.post("/onboarding/profile")
async def save_profile(profile_data: dict, user_id: str = Depends(get_current_user)):
    profile_doc = {
        "user_id": user_id,
        **profile_data,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    await db.user_profiles.update_one(
        {"user_id": user_id},
        {"$set": profile_doc},
        upsert=True
    )
    return {"message": "Profile saved"}

@api_router.get("/onboarding/profile")
async def get_profile(user_id: str = Depends(get_current_user)):
    profile = await db.user_profiles.find_one({"user_id": user_id}, {"_id": 0})
    if not profile:
        return {}
    return profile

@api_router.post("/onboarding/upload-photos")
async def upload_photos(photos: dict, user_id: str = Depends(get_current_user)):
    await db.user_profiles.update_one(
        {"user_id": user_id},
        {"$set": {"body_photos": photos, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    return {"message": "Photos uploaded"}

@api_router.post("/ai/analyze-body")
async def analyze_body(user_id: str = Depends(get_current_user)):
    profile = await db.user_profiles.find_one({"user_id": user_id}, {"_id": 0})
    if not profile or not profile.get("body_photos"):
        raise HTTPException(status_code=400, detail="Photos not uploaded")
    
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"analysis_{user_id}",
            system_message="Você é um especialista em análise postural e biomecânica. Analise as fotos corporais e identifique desvios posturais, assimetrias e recomendações."
        ).with_model("gemini", "gemini-3-flash-preview")
        
        analysis_prompt = f"Analise estas 4 fotos corporais (frente, costas, lado direito, lado esquerdo) da pessoa. Identifique: 1) Desvios posturais 2) Assimetrias musculares 3) Pontos de atenção 4) Recomendações de exercícios corretivos. Dados do usuário: Idade {profile.get('age')}, Altura {profile.get('height')}cm, Peso {profile.get('weight')}kg, Nível {profile.get('level')}."
        
        photos = profile["body_photos"]
        temp_files = []
        for position in ["front", "back", "right", "left"]:
            if position in photos:
                img_data = base64.b64decode(photos[position].split(",")[1])
                img = Image.open(io.BytesIO(img_data))
                temp_path = f"/tmp/body_{position}.jpg"
                img.save(temp_path, "JPEG")
                temp_files.append(FileContentWithMimeType(file_path=temp_path, mime_type="image/jpeg"))
        
        response = await chat.send_message(UserMessage(
            text=analysis_prompt,
            file_contents=temp_files
        ))
        
        analysis = response if isinstance(response, str) else response.text
        await db.user_profiles.update_one(
            {"user_id": user_id},
            {"$set": {"posture_analysis": analysis}}
        )
        
        return {"analysis": analysis}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

@api_router.post("/ai/generate-workout")
async def generate_workout(user_id: str = Depends(get_current_user)):
    profile = await db.user_profiles.find_one({"user_id": user_id}, {"_id": 0})
    if not profile:
        raise HTTPException(status_code=400, detail="Perfil não encontrado")
    
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"workout_{user_id}_{datetime.now().timestamp()}",
            system_message="Você é um personal trainer brasileiro especialista em periodização de treino, hipertrofia e performance. Crie planos SUPER organizados, estruturados e personalizados em PORTUGUÊS."
        ).with_model("openai", "gpt-4o")
        
        prompt = f"""Crie um plano de treino EXTREMAMENTE ORGANIZADO E ESTRUTURADO em português para:

📊 PERFIL DO ALUNO:
- Idade: {profile.get('age')} anos
- Altura: {profile.get('height')} cm
- Peso: {profile.get('weight')} kg
- Nível: {profile.get('level')}
- Tipo corporal: {profile.get('body_type')}
- Frequência: {profile.get('frequency')}x por semana
- Rotina: {profile.get('routine')}
- Análise postural: {profile.get('posture_analysis', 'Não realizada')}

IMPORTANTE: Formate a resposta EXATAMENTE assim, de forma SUPER CLARA e ORGANIZADA:

═══════════════════════════════════════
🎯 PLANO DE TREINO PERSONALIZADO - PERIODIZAÇÃO 8 SEMANAS
═══════════════════════════════════════

📅 DIVISÃO DE TREINO ({profile.get('frequency')}x por semana):
[Descreva a divisão, exemplo: Segunda: Peito/Tríceps, Quarta: Costas/Bíceps, etc]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💪 TREINO A - [NOME DO TREINO]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. [Nome do Exercício]
   • Séries: X
   • Repetições: X-X
   • Descanso: X segundos
   • Técnica: [Descreva a técnica específica]
   • Observação: [Dica importante]

2. [Próximo exercício...]
   ...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💪 TREINO B - [NOME DO TREINO]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[Mesma estrutura...]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚡ TÉCNICAS AVANÇADAS DE PERFORMANCE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. DROP SET: [Explicação e quando usar]
2. REST-PAUSE: [Explicação e quando usar]
3. SUPER SET: [Explicação e quando usar]
4. CONTROLE DE TEMPO: [Explicação e quando usar]
5. RANGE PARCIAL: [Explicação e quando usar]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📈 PROGRESSÃO SEMANAL
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Semana 1-2: [Fase de adaptação]
Semana 3-4: [Aumento de intensidade]
Semana 5-6: [Fase de hipertrofia]
Semana 7-8: [Fase de força/deload]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️ OBSERVAÇÕES IMPORTANTES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• [Observação 1 sobre execução]
• [Observação 2 sobre descanso]
• [Observação 3 sobre progressão]

═══════════════════════════════════════

Crie um plano COMPLETO, DETALHADO e ORGANIZADO. Cada treino deve ter 6-8 exercícios bem estruturados."""
        
        response = await chat.send_message(UserMessage(text=prompt))
        workout_plan = response if isinstance(response, str) else response.text
        
        plan_doc = {
            "user_id": user_id,
            "plan": {"content": workout_plan},
            "periodization": "8 semanas",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.workout_plans.insert_one(plan_doc)
        
        return {"workout_plan": workout_plan}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao gerar treino: {str(e)}")

@api_router.post("/ai/generate-diet")
async def generate_diet(user_id: str = Depends(get_current_user)):
    profile = await db.user_profiles.find_one({"user_id": user_id}, {"_id": 0})
    if not profile:
        raise HTTPException(status_code=400, detail="Perfil não encontrado")
    
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"diet_{user_id}_{datetime.now().timestamp()}",
            system_message="Você é um nutricionista esportivo brasileiro especializado em dietas fit personalizadas, hipertrofia e performance. Crie planos alimentares SUPER organizados e detalhados em PORTUGUÊS."
        ).with_model("openai", "gpt-4o")
        
        prompt = f"""Crie um plano alimentar EXTREMAMENTE ORGANIZADO E DETALHADO em português para:

📊 PERFIL DO ALUNO:
- Idade: {profile.get('age')} anos
- Altura: {profile.get('height')} cm
- Peso: {profile.get('weight')} kg
- Nível de atividade: {profile.get('level')}
- Tipo corporal: {profile.get('body_type')}
- Frequência de treino: {profile.get('frequency')}x/semana
- Rotina: {profile.get('routine')}

IMPORTANTE: Formate a resposta EXATAMENTE assim, de forma SUPER CLARA e ORGANIZADA:

═══════════════════════════════════════
🍽️ PLANO ALIMENTAR PERSONALIZADO
═══════════════════════════════════════

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 CÁLCULO DE MACRONUTRIENTES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• Calorias Totais: XXXX kcal/dia
• Proteínas: XXXg (X.Xg/kg) - XX%
• Carboidratos: XXXg - XX%
• Gorduras: XXXg - XX%
• Fibras: XXg
• Água: X.X litros/dia

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🍳 OPÇÃO 1 - CARDÁPIO COMPLETO
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

☀️ CAFÉ DA MANHÃ (7h):
• [Alimento 1] - Xg
• [Alimento 2] - Xg
• [Alimento 3] - Xml
Total: XXX kcal | P: XXg | C: XXg | G: XXg

🥤 LANCHE DA MANHÃ (10h):
• [Alimento]
Total: XXX kcal | P: XXg | C: XXg | G: XXg

🍽️ ALMOÇO (12h30):
• [Alimento 1] - Xg
• [Alimento 2] - Xg
• [Alimento 3] - Xg
Total: XXX kcal | P: XXg | C: XXg | G: XXg

⚡ PRÉ-TREINO (30min antes):
• [Alimento específico para energia]
Total: XXX kcal | P: XXg | C: XXg | G: XXg

💪 PÓS-TREINO (logo após):
• [Alimento específico para recuperação]
Total: XXX kcal | P: XXg | C: XXg | G: XXg

🍕 JANTAR (19h):
• [Alimento 1] - Xg
• [Alimento 2] - Xg
Total: XXX kcal | P: XXg | C: XXg | G: XXg

🌙 CEIA (antes de dormir):
• [Alimento rico em proteína]
Total: XXX kcal | P: XXg | C: XXg | G: XXg

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🍳 OPÇÃO 2 - CARDÁPIO ALTERNATIVO
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[Mesma estrutura com alimentos diferentes]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🍳 OPÇÃO 3 - CARDÁPIO PRÁTICO
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[Mesma estrutura com opções mais práticas/rápidas]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💊 SUPLEMENTAÇÃO SUGERIDA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. [Suplemento 1]: Dosagem e horário
2. [Suplemento 2]: Dosagem e horário
3. [Suplemento 3]: Dosagem e horário

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💧 HIDRATAÇÃO
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Meta diária: X.X litros
• Ao acordar: 500ml
• Entre refeições: 300-500ml
• Durante treino: 500-750ml
• Pós-treino: 500ml

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️ OBSERVAÇÕES IMPORTANTES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• [Dica 1 sobre preparação]
• [Dica 2 sobre timing]
• [Dica 3 sobre ajustes]

═══════════════════════════════════════

Crie um plano COMPLETO, DETALHADO e PRÁTICO. Seja específico nas quantidades e horários."""
        
        response = await chat.send_message(UserMessage(text=prompt))
        diet_plan = response if isinstance(response, str) else response.text
        
        water_intake = round((profile.get('weight', 70) * 0.035) + (profile.get('frequency', 3) * 0.5), 1)
        
        plan_doc = {
            "user_id": user_id,
            "diet": {"content": diet_plan},
            "options": [],
            "water_intake": water_intake,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.diet_plans.insert_one(plan_doc)
        
        return {"diet_plan": diet_plan, "water_intake": water_intake}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao gerar dieta: {str(e)}")

@api_router.get("/workout")
async def get_workout(user_id: str = Depends(get_current_user)):
    plan = await db.workout_plans.find_one({"user_id": user_id}, {"_id": 0}, sort=[("created_at", -1)])
    if not plan:
        return {}
    return plan

@api_router.get("/diet")
async def get_diet(user_id: str = Depends(get_current_user)):
    plan = await db.diet_plans.find_one({"user_id": user_id}, {"_id": 0}, sort=[("created_at", -1)])
    if not plan:
        return {}
    return plan

@api_router.post("/chat/message")
async def chat_message(message_data: dict, user_id: str = Depends(get_current_user)):
    user_message = message_data.get("message")
    session_id = message_data.get("session_id", f"chat_{user_id}")
    
    try:
        history = await db.chat_messages.find(
            {"user_id": user_id, "session_id": session_id},
            {"_id": 0}
        ).sort("timestamp", 1).limit(20).to_list(20)
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message="Você é o assistente pessoal do Essência Fit. Ajude com dúvidas sobre treino, alimentação, saúde e bem-estar. Seja motivador e profissional."
        ).with_model("openai", "gpt-4o")
        
        response = await chat.send_message(UserMessage(text=user_message))
        response_text = response if isinstance(response, str) else response.text
        
        user_msg_doc = {
            "message_id": f"msg_{uuid.uuid4().hex[:12]}",
            "user_id": user_id,
            "session_id": session_id,
            "message": user_message,
            "role": "user",
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        await db.chat_messages.insert_one(user_msg_doc)
        
        assistant_msg_doc = {
            "message_id": f"msg_{uuid.uuid4().hex[:12]}",
            "user_id": user_id,
            "session_id": session_id,
            "message": response_text,
            "role": "assistant",
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        await db.chat_messages.insert_one(assistant_msg_doc)
        
        return {"response": response_text}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")

@api_router.post("/chat/voice")
async def chat_voice(audio: UploadFile = File(...), user_id: str = Depends(get_current_user)):
    try:
        audio_bytes = await audio.read()
        audio_file = io.BytesIO(audio_bytes)
        audio_file.name = "audio.webm"
        
        stt = OpenAISpeechToText(api_key=EMERGENT_LLM_KEY)
        transcription = await stt.transcribe(file=audio_file, model="whisper-1", response_format="json")
        
        user_message = transcription.text
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"voice_{user_id}",
            system_message="Você é o assistente pessoal do Essência Fit. Responda de forma concisa para conversas por voz."
        ).with_model("openai", "gpt-4o")
        
        response = await chat.send_message(UserMessage(text=user_message))
        response_text = response if isinstance(response, str) else response.text
        
        return {"transcription": user_message, "response": response_text}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Voice chat failed: {str(e)}")

@api_router.post("/goals")
async def create_goal(goal_data: dict, user_id: str = Depends(get_current_user)):
    goal_doc = {
        "goal_id": f"goal_{uuid.uuid4().hex[:12]}",
        "user_id": user_id,
        **goal_data,
        "completed": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.goals.insert_one(goal_doc)
    # Remove the _id field that MongoDB adds
    goal_doc.pop("_id", None)
    return goal_doc

@api_router.get("/goals")
async def get_goals(user_id: str = Depends(get_current_user)):
    goals = await db.goals.find({"user_id": user_id}, {"_id": 0}).to_list(100)
    return goals

@api_router.put("/goals/{goal_id}")
async def update_goal(goal_id: str, update_data: dict, user_id: str = Depends(get_current_user)):
    await db.goals.update_one(
        {"goal_id": goal_id, "user_id": user_id},
        {"$set": update_data}
    )
    return {"message": "Goal updated"}

@api_router.post("/walks")
async def create_walk(walk_data: dict, user_id: str = Depends(get_current_user)):
    walk_doc = {
        "walk_id": f"walk_{uuid.uuid4().hex[:12]}",
        "user_id": user_id,
        **walk_data,
        "date": datetime.now(timezone.utc).isoformat()
    }
    await db.walks.insert_one(walk_doc)
    # Remove the _id field that MongoDB adds
    walk_doc.pop("_id", None)
    return walk_doc

@api_router.get("/walks")
async def get_walks(user_id: str = Depends(get_current_user)):
    walks = await db.walks.find({" user_id": user_id}, {"_id": 0}).sort("date", -1).to_list(100)
    return walks

@api_router.post("/feedback")
async def create_feedback(feedback_data: dict, user_id: str = Depends(get_current_user)):
    feedback_doc = {
        "feedback_id": f"feedback_{uuid.uuid4().hex[:12]}",
        "user_id": user_id,
        "rating": feedback_data.get("rating"),
        "comment": feedback_data.get("comment"),
        "page": feedback_data.get("page"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.feedbacks.insert_one(feedback_doc)
    return {"message": "Feedback enviado com sucesso!", "feedback_id": feedback_doc["feedback_id"]}

@api_router.get("/feedback")
async def get_feedback(user_id: str = Depends(get_current_user)):
    feedbacks = await db.feedbacks.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return feedbacks

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()