# Тестирование скорости API через curl и Postman

## curl - Примеры команд

### 1. Health Check (самый простой запрос)

```bash
# С измерением времени
time curl -v "https://script.google.com/macros/s/AKfycbyqoZrYN14xw3LvC_tkkaaxsvpdmXBqShfzEqbyORV3_G-ptzfwoVUVQJNDEW06AD14/exec?path=health"

# С детальной статистикой
curl -w "\nTime Total: %{time_total}s\nTime Connect: %{time_connect}s\nTime Start Transfer: %{time_starttransfer}s\nSize: %{size_download} bytes\nSpeed: %{speed_download} bytes/s\nHTTP Code: %{http_code}\n" \
  -s -o /dev/null \
  "https://script.google.com/macros/s/AKfycbyqoZrYN14xw3LvC_tkkaaxsvpdmXBqShfzEqbyORV3_G-ptzfwoVUVQJNDEW06AD14/exec?path=health"
```

### 2. Login (POST запрос)

```bash
curl -w "\nTime: %{time_total}s\n" \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"path":"auth/login","login":"111","password":"111"}' \
  -v \
  "https://script.google.com/macros/s/AKfycbyqoZrYN14xw3LvC_tkkaaxsvpdmXBqShfzEqbyORV3_G-ptzfwoVUVQJNDEW06AD14/exec"
```

### 3. List Routes (GET с параметрами)

```bash
# Замените STUDENT_ID и TOKEN на реальные значения
curl -w "\nTime: %{time_total}s\n" \
  "https://script.google.com/macros/s/AKfycbyqoZrYN14xw3LvC_tkkaaxsvpdmXBqShfzEqbyORV3_G-ptzfwoVUVQJNDEW06AD14/exec?path=routes/list&studentId=STUDENT_ID&token=TOKEN"
```

### 4. Get Route Meta (быстрый эндпоинт - только метаданные)

```bash
curl -w "\nTime: %{time_total}s\n" \
  "https://script.google.com/macros/s/AKfycbyqoZrYN14xw3LvC_tkkaaxsvpdmXBqShfzEqbyORV3_G-ptzfwoVUVQJNDEW06AD14/exec?path=routes/getMeta&routeId=ROUTE_ID&token=TOKEN"
```

### 5. Get Route Full (может быть медленным - со всеми points)

```bash
curl -w "\nTime: %{time_total}s\nSize: %{size_download} bytes\n" \
  "https://script.google.com/macros/s/AKfycbyqoZrYN14xw3LvC_tkkaaxsvpdmXBqShfzEqbyORV3_G-ptzfwoVUVQJNDEW06AD14/exec?path=routes/get&routeId=ROUTE_ID&limit=100&token=TOKEN"
```

### 6. Тестирование через прокси (если используется)

```bash
curl -w "\nTime: %{time_total}s\n" \
  "http://127.0.0.1:8787?path=health"
```

### 7. Сравнение прямого доступа vs прокси

```bash
# Прямой доступ
echo "=== DIRECT ==="
time curl -s "https://script.google.com/macros/s/AKfycbyqoZrYN14xw3LvC_tkkaaxsvpdmXBqShfzEqbyORV3_G-ptzfwoVUVQJNDEW06AD14/exec?path=health" > /dev/null

# Через прокси
echo "=== PROXY ==="
time curl -s "http://127.0.0.1:8787?path=health" > /dev/null
```

### 8. Множественные запросы для среднего времени

```bash
# 10 запросов подряд
total=0
for i in {1..10}; do
  time=$(curl -w "%{time_total}" -s -o /dev/null "https://script.google.com/macros/s/AKfycbyqoZrYN14xw3LvC_tkkaaxsvpdmXBqShfzEqbyORV3_G-ptzfwoVUVQJNDEW06AD14/exec?path=health")
  echo "Request $i: ${time}s"
  total=$(echo "$total + $time" | bc)
done
avg=$(echo "scale=3; $total / 10" | bc)
echo "Average: ${avg}s"
```

## Postman - Настройка

### 1. Создание коллекции

1. Создайте новую коллекцию "API Speed Test"
2. В настройках коллекции → Variables добавьте:
   - `base_url`: `https://script.google.com/macros/s/AKfycbyqoZrYN14xw3LvC_tkkaaxsvpdmXBqShfzEqbyORV3_G-ptzfwoVUVQJNDEW06AD14/exec`
   - `token`: ваш токен (или установите после логина)

### 2. Создание запросов

#### Health Check (GET)
- Method: `GET`
- URL: `{{base_url}}?path=health`
- Pre-request Script (для измерения времени):
```javascript
pm.environment.set("request_start", Date.now());
```
- Tests (для вывода времени):
```javascript
const responseTime = Date.now() - pm.environment.get("request_start");
console.log(`Response time: ${responseTime}ms`);
pm.test(`Response time < 2000ms`, function () {
    pm.expect(responseTime).to.be.below(2000);
});
```

#### Login (POST)
- Method: `POST`
- URL: `{{base_url}}`
- Headers: `Content-Type: application/json`
- Body (raw JSON):
```json
{
  "path": "auth/login",
  "login": "111",
  "password": "111"
}
```
- Tests (сохранение токена):
```javascript
const jsonData = pm.response.json();
if (jsonData.token) {
    pm.collectionVariables.set("token", jsonData.token);
}
```

#### List Routes (GET)
- Method: `GET`
- URL: `{{base_url}}?path=routes/list&studentId=STUDENT_ID&token={{token}}`

#### Get Route Meta (GET)
- Method: `GET`
- URL: `{{base_url}}?path=routes/getMeta&routeId=ROUTE_ID&token={{token}}`

### 3. Запуск коллекции с измерением времени

1. Откройте коллекцию
2. Нажмите "Run" (▶️)
3. Выберите все запросы
4. Нажмите "Run [Collection Name]"
5. Посмотрите "Time" колонку для каждого запроса

### 4. Мониторинг в Postman Console

1. View → Show Postman Console
2. Видите время выполнения каждого запроса в логах

## Интерпретация результатов

### Хорошее время отклика:
- Health check: < 500ms
- Login: < 1000ms
- List Routes: < 1500ms
- Get Route Meta: < 1500ms
- Get Route (с points): < 3000ms (зависит от количества точек)

### Проблемы если:
- Health check > 2000ms → проблема с сетью или Google Apps Script
- Login > 3000ms → проблема с бэкендом (читает весь лист users)
- Get Route Meta > 3000ms → проблема с поиском route
- Разница между прямым доступом и прокси > 500ms → прокси добавляет задержку

### Полезные curl опции:

- `-w` - показать статистику после запроса
- `-v` - подробный вывод
- `-s` - тихий режим (без прогресс-бара)
- `-o /dev/null` - не сохранять ответ
- `time` - общее время выполнения команды

## Быстрая проверка скорости

```bash
# Простой скрипт для быстрой проверки
#!/bin/bash
ENDPOINT="https://script.google.com/macros/s/AKfycbyqoZrYN14xw3LvC_tkkaaxsvpdmXBqShfzEqbyORV3_G-ptzfwoVUVQJNDEW06AD14/exec"

echo "Testing endpoint speed..."
for i in {1..5}; do
  time=$(curl -w "%{time_total}" -s -o /dev/null "${ENDPOINT}?path=health")
  echo "Request $i: ${time}s"
done
```

