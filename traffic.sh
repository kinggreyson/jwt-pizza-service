Host=https://pizza-service.kingpizza.click

while true; do
  TOKEN=$(curl -s -X PUT $Host/api/auth -H 'Content-Type: application/json' \
    -d '{"email":"a@jwt.com","password":"admin"}' | sed -E 's/.*"token":"([^"]+)".*/\1/')

  curl -s $Host/api/order/menu > /dev/null
  curl -s $Host/api/franchise > /dev/null
  curl -s $Host/api/order -H "Authorization: Bearer $TOKEN" > /dev/null

  code=$(curl -s -o /dev/null -w "%{http_code}" -X POST $Host/api/order \
    -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
    -d '{"franchiseId":1,"storeId":1,"items":[{"menuId":1,"description":"Veggie","price":0.05}]}')
  echo "$(date '+%Y-%m-%d %H:%M:%S') order=$code" >> traffic.log

  curl -s -X DELETE $Host/api/auth -H "Authorization: Bearer $TOKEN" > /dev/null
  sleep 10
done