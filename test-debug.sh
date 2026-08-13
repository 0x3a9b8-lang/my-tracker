#!/bin/bash

# Скрипт для детальной диагностики проблем с производительностью
DIRECT_ENDPOINT="${TARGET_GS_ENDPOINT:-https://script.google.com/macros/s/AKfycbyqoZrYN14xw3LvC_tkkaaxsvpdmXBqShfzEqbyORV3_G-ptzfwoVUVQJNDEW06AD14/exec}"

echo "=========================================="
echo "Detailed Performance Diagnostics"
echo "=========================================="
echo ""

# Функция для детального анализа времени
test_detailed() {
  local name=$1
  local url=$2
  
  echo "--- $name ---"
  curl -w "\nTime Breakdown:\n  Total: %{time_total}s\n  DNS: %{time_namelookup}s\n  Connect: %{time_connect}s\n  SSL: %{time_appconnect}s\n  Start Transfer: %{time_starttransfer}s\n  Size: %{size_download} bytes\n  Speed: %{speed_download} bytes/s\nHTTP Code: %{http_code}\n" \
    -L -s -o /dev/null \
    "$url"
  echo ""
}

# 1. Health Check (самый простой - не обращается к Sheets)
test_detailed "Health Check (No Sheets access)" \
  "${DIRECT_ENDPOINT}?path=health"

# 2. Login через GET
test_detailed "Login (GET) - 4 users in database" \
  "${DIRECT_ENDPOINT}?path=auth/login&login=111&password=111"

echo "=========================================="
echo "Network vs Processing Time Analysis"
echo "=========================================="
echo ""
echo "Making 5 consecutive requests (checking consistency)..."
echo ""

total_dns=0
total_connect=0
total_transfer=0
total_total=0

for i in {1..5}; do
  echo "Request $i:"
  stats=$(curl -w "DNS:%{time_namelookup}|Connect:%{time_connect}|Transfer:%{time_starttransfer}|Total:%{time_total}" -L -s -o /dev/null "${DIRECT_ENDPOINT}?path=health")
  
  dns=$(echo "$stats" | sed -n 's/.*DNS:\([0-9.]*\).*/\1/p')
  connect=$(echo "$stats" | sed -n 's/.*Connect:\([0-9.]*\).*/\1/p')
  transfer=$(echo "$stats" | sed -n 's/.*Transfer:\([0-9.]*\).*/\1/p')
  total=$(echo "$stats" | sed -n 's/.*Total:\([0-9.]*\).*/\1/p')
  
  echo "  DNS: ${dns}s | Connect: ${connect}s | Start Transfer: ${transfer}s | Total: ${total}s"
  echo "  Processing time (Total - Transfer): $(echo "scale=3; $total - $transfer" | bc)s"
  echo ""
  
  total_dns=$(echo "$total_dns + $dns" | bc)
  total_connect=$(echo "$total_connect + $connect" | bc)
  total_transfer=$(echo "$total_transfer + $transfer" | bc)
  total_total=$(echo "$total_total + $total" | bc)
  
  sleep 0.5
done

avg_dns=$(echo "scale=3; $total_dns / 5" | bc)
avg_connect=$(echo "scale=3; $total_connect / 5" | bc)
avg_transfer=$(echo "scale=3; $total_transfer / 5" | bc)
avg_total=$(echo "scale=3; $total_total / 5" | bc)
avg_processing=$(echo "scale=3; $avg_total - $avg_transfer" | bc)

echo "=========================================="
echo "Average Times:"
echo "  DNS lookup: ${avg_dns}s"
echo "  Connection: ${avg_connect}s"
echo "  Start Transfer: ${avg_transfer}s"
echo "  Total: ${avg_total}s"
echo "  Processing (server time): ${avg_processing}s"
echo "=========================================="
echo ""
echo "If 'Processing' time is > 2s, the problem is in Google Apps Script"
echo "If 'Processing' time is < 0.5s, the problem is network/location"

