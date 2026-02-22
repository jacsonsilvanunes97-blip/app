#!/usr/bin/env python3
"""
Essência Fit Backend API Testing Suite
Tests all backend endpoints with proper authentication
"""

import requests
import sys
import json
import base64
import io
from datetime import datetime, timezone, timedelta
from PIL import Image
import subprocess
import time

class EssenciaFitAPITester:
    def __init__(self):
        self.base_url = "https://essencia-fit.preview.emergentagent.com/api"
        self.session_token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log_result(self, test_name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name} - PASSED")
        else:
            self.failed_tests.append({"test": test_name, "details": details})
            print(f"❌ {test_name} - FAILED: {details}")

    def create_test_session(self):
        """Create test user and session in MongoDB"""
        print("\n🔧 Creating test user and session...")
        
        timestamp = int(time.time())
        user_id = f"test-user-{timestamp}"
        session_token = f"test_session_{timestamp}"
        
        mongo_script = f'''
        use('test_database');
        var userId = '{user_id}';
        var sessionToken = '{session_token}';
        db.users.insertOne({{
          user_id: userId,
          email: 'test.user.{timestamp}@essenciafit.com',
          name: 'Test User',
          picture: 'https://via.placeholder.com/150',
          created_at: new Date()
        }});
        db.user_sessions.insertOne({{
          user_id: userId,
          session_token: sessionToken,
          expires_at: new Date(Date.now() + 7*24*60*60*1000),
          created_at: new Date()
        }});
        print('Session created successfully');
        '''
        
        try:
            result = subprocess.run(
                ['mongosh', '--eval', mongo_script],
                capture_output=True,
                text=True,
                timeout=30
            )
            
            if result.returncode == 0:
                self.user_id = user_id
                self.session_token = session_token
                print(f"✅ Test session created - User ID: {user_id}")
                print(f"✅ Session Token: {session_token}")
                return True
            else:
                print(f"❌ MongoDB error: {result.stderr}")
                return False
                
        except Exception as e:
            print(f"❌ Failed to create test session: {str(e)}")
            return False

    def make_request(self, method, endpoint, data=None, files=None, expected_status=200):
        """Make authenticated API request"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if self.session_token:
            headers['Authorization'] = f'Bearer {self.session_token}'
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                if files:
                    # Remove Content-Type for file uploads
                    headers.pop('Content-Type', None)
                    response = requests.post(url, headers=headers, files=files, timeout=30)
                else:
                    response = requests.post(url, headers=headers, json=data, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, headers=headers, json=data, timeout=30)
            
            success = response.status_code == expected_status
            return success, response
            
        except Exception as e:
            return False, str(e)

    def test_root_endpoint(self):
        """Test API root endpoint"""
        success, response = self.make_request('GET', '')
        if success:
            try:
                data = response.json()
                success = "Essência Fit API" in data.get("message", "")
                self.log_result("Root Endpoint", success, "" if success else f"Unexpected response: {data}")
            except:
                self.log_result("Root Endpoint", False, "Invalid JSON response")
        else:
            self.log_result("Root Endpoint", False, f"Request failed: {response}")

    def test_auth_me(self):
        """Test /auth/me endpoint"""
        success, response = self.make_request('GET', 'auth/me')
        if success:
            try:
                data = response.json()
                success = data.get("user_id") == self.user_id
                self.log_result("Auth Me", success, "" if success else f"User ID mismatch: {data}")
            except:
                self.log_result("Auth Me", False, "Invalid JSON response")
        else:
            self.log_result("Auth Me", False, f"Request failed: {response}")

    def test_profile_operations(self):
        """Test profile save and get operations"""
        # Test saving profile
        profile_data = {
            "age": 25,
            "height": 175.0,
            "weight": 70.0,
            "level": "Intermediário",
            "body_type": "Natural",
            "frequency": 4,
            "routine": "Manhã"
        }
        
        success, response = self.make_request('POST', 'onboarding/profile', data=profile_data)
        if success:
            try:
                data = response.json()
                success = data.get("message") == "Profile saved"
                self.log_result("Save Profile", success, "" if success else f"Unexpected response: {data}")
            except:
                self.log_result("Save Profile", False, "Invalid JSON response")
        else:
            self.log_result("Save Profile", False, f"Request failed: {response}")
        
        # Test getting profile
        success, response = self.make_request('GET', 'onboarding/profile')
        if success:
            try:
                data = response.json()
                success = data.get("age") == 25 and data.get("height") == 175.0
                self.log_result("Get Profile", success, "" if success else f"Profile data mismatch: {data}")
            except:
                self.log_result("Get Profile", False, "Invalid JSON response")
        else:
            self.log_result("Get Profile", False, f"Request failed: {response}")

    def create_test_image(self):
        """Create a test image in base64 format"""
        # Create a simple test image with some visual features
        img = Image.new('RGB', (200, 200), color='white')
        # Add some visual features (not uniform)
        pixels = img.load()
        for i in range(200):
            for j in range(200):
                # Create a gradient pattern
                pixels[i, j] = (i % 255, j % 255, (i + j) % 255)
        
        # Convert to base64
        buffer = io.BytesIO()
        img.save(buffer, format='JPEG')
        img_data = buffer.getvalue()
        img_base64 = base64.b64encode(img_data).decode('utf-8')
        return f"data:image/jpeg;base64,{img_base64}"

    def test_photo_upload(self):
        """Test photo upload functionality"""
        # Create test photos
        test_photos = {
            "front": self.create_test_image(),
            "back": self.create_test_image(),
            "right": self.create_test_image(),
            "left": self.create_test_image()
        }
        
        success, response = self.make_request('POST', 'onboarding/upload-photos', data=test_photos)
        if success:
            try:
                data = response.json()
                success = data.get("message") == "Photos uploaded"
                self.log_result("Upload Photos", success, "" if success else f"Unexpected response: {data}")
            except:
                self.log_result("Upload Photos", False, "Invalid JSON response")
        else:
            self.log_result("Upload Photos", False, f"Request failed: {response}")

    def test_ai_analysis(self):
        """Test AI body analysis"""
        print("\n🤖 Testing AI Analysis (may take 30+ seconds)...")
        success, response = self.make_request('POST', 'ai/analyze-body', expected_status=200)
        if success:
            try:
                data = response.json()
                success = "analysis" in data and len(data["analysis"]) > 10
                self.log_result("AI Body Analysis", success, "" if success else f"No analysis content: {data}")
            except:
                self.log_result("AI Body Analysis", False, "Invalid JSON response")
        else:
            self.log_result("AI Body Analysis", False, f"Request failed: {response}")

    def test_workout_generation(self):
        """Test workout plan generation"""
        print("\n💪 Testing Workout Generation (may take 30+ seconds)...")
        success, response = self.make_request('POST', 'ai/generate-workout', expected_status=200)
        if success:
            try:
                data = response.json()
                success = "workout_plan" in data and len(data["workout_plan"]) > 10
                self.log_result("Generate Workout", success, "" if success else f"No workout content: {data}")
            except:
                self.log_result("Generate Workout", False, "Invalid JSON response")
        else:
            self.log_result("Generate Workout", False, f"Request failed: {response}")

    def test_diet_generation(self):
        """Test diet plan generation"""
        print("\n🥗 Testing Diet Generation (may take 30+ seconds)...")
        success, response = self.make_request('POST', 'ai/generate-diet', expected_status=200)
        if success:
            try:
                data = response.json()
                success = "diet_plan" in data and "water_intake" in data
                self.log_result("Generate Diet", success, "" if success else f"Missing diet data: {data}")
            except:
                self.log_result("Generate Diet", False, "Invalid JSON response")
        else:
            self.log_result("Generate Diet", False, f"Request failed: {response}")

    def test_get_plans(self):
        """Test getting workout and diet plans"""
        # Test get workout
        success, response = self.make_request('GET', 'workout')
        if success:
            try:
                data = response.json()
                success = "plan" in data or data == {}  # Empty is OK if no plan exists
                self.log_result("Get Workout Plan", success, "" if success else f"Unexpected response: {data}")
            except:
                self.log_result("Get Workout Plan", False, "Invalid JSON response")
        else:
            self.log_result("Get Workout Plan", False, f"Request failed: {response}")

        # Test get diet
        success, response = self.make_request('GET', 'diet')
        if success:
            try:
                data = response.json()
                success = "diet" in data or data == {}  # Empty is OK if no plan exists
                self.log_result("Get Diet Plan", success, "" if success else f"Unexpected response: {data}")
            except:
                self.log_result("Get Diet Plan", False, "Invalid JSON response")
        else:
            self.log_result("Get Diet Plan", False, f"Request failed: {response}")

    def test_chat(self):
        """Test chat functionality"""
        print("\n💬 Testing Chat (may take 15+ seconds)...")
        chat_data = {
            "message": "Olá, quais são os melhores exercícios para hipertrofia?",
            "session_id": f"test_chat_{self.user_id}"
        }
        
        success, response = self.make_request('POST', 'chat/message', data=chat_data)
        if success:
            try:
                data = response.json()
                success = "response" in data and len(data["response"]) > 10
                self.log_result("Chat Message", success, "" if success else f"No chat response: {data}")
            except:
                self.log_result("Chat Message", False, "Invalid JSON response")
        else:
            self.log_result("Chat Message", False, f"Request failed: {response}")

    def test_goals(self):
        """Test goals functionality"""
        # Create goal
        goal_data = {
            "title": "Perder peso",
            "target": 70.0,
            "current": 75.0,
            "unit": "kg"
        }
        
        success, response = self.make_request('POST', 'goals', data=goal_data)
        goal_id = None
        if success:
            try:
                data = response.json()
                goal_id = data.get("goal_id")
                success = goal_id is not None and data.get("title") == "Perder peso"
                self.log_result("Create Goal", success, "" if success else f"Goal creation failed: {data}")
            except:
                self.log_result("Create Goal", False, "Invalid JSON response")
        else:
            self.log_result("Create Goal", False, f"Request failed: {response}")

        # Get goals
        success, response = self.make_request('GET', 'goals')
        if success:
            try:
                data = response.json()
                success = isinstance(data, list) and len(data) > 0
                self.log_result("Get Goals", success, "" if success else f"No goals found: {data}")
            except:
                self.log_result("Get Goals", False, "Invalid JSON response")
        else:
            self.log_result("Get Goals", False, f"Request failed: {response}")

        # Update goal if we have goal_id
        if goal_id:
            update_data = {"current": 73.0}
            success, response = self.make_request('PUT', f'goals/{goal_id}', data=update_data)
            if success:
                try:
                    data = response.json()
                    success = data.get("message") == "Goal updated"
                    self.log_result("Update Goal", success, "" if success else f"Goal update failed: {data}")
                except:
                    self.log_result("Update Goal", False, "Invalid JSON response")
            else:
                self.log_result("Update Goal", False, f"Request failed: {response}")

    def test_walks(self):
        """Test walks functionality"""
        # Create walk
        walk_data = {
            "distance_km": 5.0,
            "time_minutes": 30
        }
        
        success, response = self.make_request('POST', 'walks', data=walk_data)
        if success:
            try:
                data = response.json()
                success = data.get("distance_km") == 5.0 and data.get("time_minutes") == 30
                self.log_result("Create Walk", success, "" if success else f"Walk creation failed: {data}")
            except:
                self.log_result("Create Walk", False, "Invalid JSON response")
        else:
            self.log_result("Create Walk", False, f"Request failed: {response}")

        # Get walks
        success, response = self.make_request('GET', 'walks')
        if success:
            try:
                data = response.json()
                success = isinstance(data, list) and len(data) > 0
                self.log_result("Get Walks", success, "" if success else f"No walks found: {data}")
            except:
                self.log_result("Get Walks", False, "Invalid JSON response")
        else:
            self.log_result("Get Walks", False, f"Request failed: {response}")

    def test_logout(self):
        """Test logout functionality"""
        success, response = self.make_request('POST', 'auth/logout')
        if success:
            try:
                data = response.json()
                success = data.get("message") == "Logged out"
                self.log_result("Logout", success, "" if success else f"Logout failed: {data}")
            except:
                self.log_result("Logout", False, "Invalid JSON response")
        else:
            self.log_result("Logout", False, f"Request failed: {response}")

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Essência Fit Backend API Tests")
        print("=" * 50)
        
        # Create test session
        if not self.create_test_session():
            print("❌ Cannot proceed without test session")
            return False
        
        # Run tests in order
        print("\n📡 Testing Basic Endpoints...")
        self.test_root_endpoint()
        self.test_auth_me()
        
        print("\n👤 Testing Profile Operations...")
        self.test_profile_operations()
        self.test_photo_upload()
        
        print("\n🤖 Testing AI Features...")
        self.test_ai_analysis()
        self.test_workout_generation()
        self.test_diet_generation()
        
        print("\n📊 Testing Data Retrieval...")
        self.test_get_plans()
        
        print("\n💬 Testing Interactive Features...")
        self.test_chat()
        
        print("\n🎯 Testing Goals & Walks...")
        self.test_goals()
        self.test_walks()
        
        print("\n🚪 Testing Logout...")
        self.test_logout()
        
        # Print summary
        print("\n" + "=" * 50)
        print(f"📊 BACKEND TEST SUMMARY")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {len(self.failed_tests)}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in self.failed_tests:
                print(f"  - {test['test']}: {test['details']}")
        
        return len(self.failed_tests) == 0

def main():
    tester = EssenciaFitAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())
