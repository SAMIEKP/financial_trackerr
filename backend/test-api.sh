#!/bin/bash

# Financial Tracker API Test Script
BASE_URL="http://localhost:3002"

echo "🧪 Testing Financial Tracker API"
echo "================================"
echo ""

# Test 1: Health Check
echo "1️⃣  Testing Health Check..."
curl -s $BASE_URL/health | python3 -m json.tool
echo ""

# Test 2: Login
echo "2️⃣  Testing Login..."
LOGIN_RESPONSE=$(curl -s -X POST $BASE_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@financetracker.com","password":"demo123"}')

echo $LOGIN_RESPONSE | python3 -m json.tool
echo ""

# Extract token
TOKEN=$(echo $LOGIN_RESPONSE | python3 -c "import sys, json; print(json.load(sys.stdin)['data']['token'])")

echo "✅ Token obtained: ${TOKEN:0:20}..."
echo ""

# Test 3: Get Transactions
echo "3️⃣  Testing Get Transactions..."
curl -s $BASE_URL/api/transactions \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
echo ""

# Test 4: Get Accounts
echo "4️⃣  Testing Get Accounts..."
curl -s $BASE_URL/api/accounts \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
echo ""

# Test 5: Get Budgets
echo "5️⃣  Testing Get Budgets..."
curl -s $BASE_URL/api/budgets \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
echo ""

echo "✅ All tests completed!"
