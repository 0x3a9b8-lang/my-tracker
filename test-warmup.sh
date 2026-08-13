#!/bin/bash

# Скрипт для проверки холодного старта vs теплого
DIRECT_ENDPOINT="${TARGET_GS_ENDPOINT:-https://script.google.com/macros/s/AKfycbyqoZrYN14xw3LvC_tkkaaxsvpdmXBqShfzEqbyORV3_G-ptzfwoVUVQJNDEW06AD14/exec}"

echo "=========================================="
echo "Testing Cold Start vs Warm Requests"
echo "=========================================="
echo ""
echo "Waiting 60 seconds (cold start simulation)..."
sleep 60
echo ""

echo "--- First Request (Cold Start) ---"
time1=$(curl -w "%{time_total}" -L -s -o /dev/null "${DIRECT_ENDPOINT}?path=health")
echo "Time: ${time1}s"
echo ""

echo "--- Second Request (Should be warm) ---"
time2=$(curl -w "%{time_total}" -L -s -o /dev/null "${DIRECT_ENDPOINT}?path=health")
echo "Time: ${time2}s"
echo ""

echo "--- Third Request (Should be warm) ---"
time3=$(curl -w "%{time_total}" -L -s -o /dev/null "${DIRECT_ENDPOINT}?path=health")
echo "Time: ${time3}s"
echo ""

echo "--- Making 10 rapid requests ---"
total=0
for i in {1..10}; do
  time=$(curl -w "%{time_total}" -L -s -o /dev/null "${DIRECT_ENDPOINT}?path=health")
  echo "Request $i: ${time}s"
  total=$(echo "$total + $time" | bc)
  sleep 0.5
done
avg=$(echo "scale=3; $total / 10" | bc)
echo "Average (warm): ${avg}s"
echo ""

echo "Cold start difference: $(echo "scale=3; $time1 - $avg" | bc)s"

