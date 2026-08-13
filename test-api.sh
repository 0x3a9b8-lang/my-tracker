#!/bin/bash

# Скрипт для тестирования скорости API через curl
# Замените YOUR_ENDPOINT на ваш реальный endpoint

# Прямой доступ к Google Apps Script
DIRECT_ENDPOINT="${TARGET_GS_ENDPOINT:-https://script.google.com/macros/s/AKfycbyqoZrYN14xw3LvC_tkkaaxsvpdmXBqShfzEqbyORV3_G-ptzfwoVUVQJNDEW06AD14/exec}"

# Через Cloudflare Workers (продакшен прокси)
CLOUDFLARE_PROXY="${EXPO_PUBLIC_GS_ENDPOINT:-https://gs-proxy.perec-apa29.workers.dev}"

# Локальный прокси (dev)
LOCAL_PROXY="${GS_ENDPOINT_DEV:-http://127.0.0.1:8787}"

echo "=========================================="
echo "Testing API Speed with curl"
echo "=========================================="
echo ""

# Функция для измерения времени запроса
test_request() {
  local name=$1
  local url=$2
  local method=${3:-GET}
  local data=${4:-""}
  
  echo "--- $name ---"
  
  if [ "$method" = "POST" ]; then
    if [ -n "$data" ]; then
      # POST с body - добавляем -L для следования редиректам
      time curl -w "\nTime: %{time_total}s\nTotal: %{size_download} bytes\nSpeed: %{speed_download} bytes/s\nHTTP Code: %{http_code}\n" \
        -L \
        -X POST \
        -H "Content-Type: application/json" \
        -d "$data" \
        -s -o /dev/null \
        "$url"
    else
      # POST без body
      time curl -w "\nTime: %{time_total}s\nTotal: %{size_download} bytes\nSpeed: %{speed_download} bytes/s\nHTTP Code: %{http_code}\n" \
        -L \
        -X POST \
        -H "Content-Type: application/json" \
        -s -o /dev/null \
        "$url"
    fi
  else
    # GET запрос - добавляем -L для следования редиректам
    time curl -w "\nTime: %{time_total}s\nTotal: %{size_download} bytes\nSpeed: %{speed_download} bytes/s\nHTTP Code: %{http_code}\n" \
      -L \
      -s -o /dev/null \
      "$url"
  fi
  echo ""
}

# 1. Health check (GET)
echo "=== 1. DIRECT ENDPOINT (Google Apps Script) ==="
test_request "Health Check (GET)" \
  "${DIRECT_ENDPOINT}?path=health"

# 2. Login (POST) - пробуем и POST и GET для сравнения
test_request "Login (POST)" \
  "${DIRECT_ENDPOINT}" \
  "POST" \
  '{"path":"auth/login","login":"111","password":"111"}'

# Login через GET (возможно работает лучше)
test_request "Login (GET)" \
  "${DIRECT_ENDPOINT}?path=auth/login&login=111&password=111"

# 3. List Routes (GET)
# Замените STUDENT_ID и TOKEN на реальные значения после логина
STUDENT_ID="your_student_id"
TOKEN="your_token"
test_request "List Routes (GET)" \
  "${DIRECT_ENDPOINT}?path=routes/list&studentId=${STUDENT_ID}&token=${TOKEN}"

# 4. Get Route Meta (GET) - быстрый эндпоинт
ROUTE_ID="your_route_id"
test_request "Get Route Meta (GET)" \
  "${DIRECT_ENDPOINT}?path=routes/getMeta&routeId=${ROUTE_ID}&token=${TOKEN}"

# 5. Get Route (GET) - может быть медленным
test_request "Get Route Full (GET)" \
  "${DIRECT_ENDPOINT}?path=routes/get&routeId=${ROUTE_ID}&limit=100&token=${TOKEN}"

echo ""
echo "=== 2. CLOUDFLARE WORKERS PROXY (Production) ==="

test_request "Health Check via Cloudflare (GET)" \
  "${CLOUDFLARE_PROXY}?path=health"

test_request "Login via Cloudflare (POST)" \
  "${CLOUDFLARE_PROXY}" \
  "POST" \
  '{"path":"auth/login","login":"111","password":"111"}'

test_request "Login via Cloudflare (GET)" \
  "${CLOUDFLARE_PROXY}?path=auth/login&login=111&password=111"

echo ""
echo "=== 3. LOCAL PROXY (localhost:8787) ==="

# Те же запросы через локальный прокси
test_request "Health Check via Local Proxy (GET)" \
  "${LOCAL_PROXY}?path=health"

test_request "Login via Local Proxy (POST)" \
  "${LOCAL_PROXY}" \
  "POST" \
  '{"path":"auth/login","login":"111","password":"111"}'

# Сравнение времени
echo ""
echo "=========================================="
echo "Multiple requests for average timing"
echo "=========================================="

echo "Making 5 health checks..."
echo ""
echo "--- Direct Endpoint ---"
total=0
for i in {1..5}; do
  time=$(curl -w "%{time_total}" -L -s -o /dev/null "${DIRECT_ENDPOINT}?path=health")
  echo "Request $i: ${time}s"
  total=$(echo "$total + $time" | bc)
done
avg=$(echo "scale=3; $total / 5" | bc)
echo "Average time (Direct): ${avg}s"
echo ""

echo "--- Cloudflare Proxy ---"
total2=0
for i in {1..5}; do
  time=$(curl -w "%{time_total}" -L -s -o /dev/null "${CLOUDFLARE_PROXY}?path=health")
  echo "Request $i: ${time}s"
  total2=$(echo "$total2 + $time" | bc)
done
avg2=$(echo "scale=3; $total2 / 5" | bc)
echo "Average time (Cloudflare): ${avg2}s"
echo ""

diff=$(echo "scale=3; $avg - $avg2" | bc)
echo "Difference: ${diff}s (negative means Cloudflare is faster)"
echo ""

