# D5.1 API Endpoint Inventory: URG Web Store (Juice Shop)

Base URL: `http://localhost:3000`
Source: browser HAR capture, 28 December 2026. Personal and card data in the examples is replaced with placeholders. Long responses are shortened.

**Authentication column:** "Token" means `Authorization: Bearer <token>` from the login response. "Verified" means a test proved it: a public endpoint answered without a token, or a protected one refused without it. Other rows are expected behaviour and have not been tested without a token.

| # | Method | Path | Authentication (to verify) | Status seen | Purpose |
|---|--------|------|----------------|-------------|---------|
| 1 | POST | /api/Users/ | None (verified) | 201 | Register |
| 2 | GET | /api/SecurityQuestions/ | None | 304 | List security questions |
| 3 | POST | /api/SecurityAnswers/ | None | 201 | Save security answer |
| 4 | POST | /rest/user/login | None (verified) | 200 | Log in and get token |
| 5 | GET | /rest/user/whoami | Optional | 200 | Current user |
| 6 | GET | /rest/products/search?q= | None (verified) | 304 | Search products |
| 7 | GET | /api/Products/{id} | None (verified) | 304 | Product details |
| 8 | GET | /rest/basket/{basketId} | Token (verified) | 200 | View basket |
| 9 | POST | /api/BasketItems/ | Token | 200 | Add to basket |
| 10 | GET | /api/Addresss | Token | 200 | List addresses |
| 11 | POST | /api/Addresss/ | Token | 201 | Add address |
| 12 | GET | /api/Addresss/{id} | Token | 200 | View one address |
| 13 | GET | /api/Deliverys | None | 304 | Delivery options |
| 14 | GET | /rest/wallet/balance | Token (verified) | 304 | Wallet balance |
| 15 | POST | /api/Cards/ | Token | 201 | Add payment card |
| 16 | GET | /api/Cards/{id} | Token | 200 | View card (number masked) |
| 17 | POST | /rest/basket/{basketId}/checkout | Token | 200 | Place order |
| 18 | GET | /rest/track-order/{orderId} | None | 200 | Track order |

Status 304 means the browser reused a saved copy. A fresh request is expected to return 200.

## Example requests and responses

### 1. Register
Request: `{"email":"<email>","password":"<password>","passwordRepeat":"<password>","securityQuestion":{"id":1},"securityAnswer":"<answer>"}`
Response: `{"status":"success","data":{"id":31,"email":"<email>","role":"customer","isActive":true}}`

### 2. Security questions
Request: no body
Response: `{"status":"success","data":[{"id":1,"question":"Your eldest siblings middle name?"}]}`

### 3. Security answer
Request: `{"UserId":31,"answer":"<answer>","SecurityQuestionId":1}`
Response: `{"status":"success","data":{"id":28,"UserId":31,"SecurityQuestionId":1}}`

### 4. Login
Request: `{"email":"<email>","password":"<password>"}`
Response: `{"authentication":{"token":"<token>","bid":8,"umail":"<email>"}}`

### 5. Current user
Request: no body
Response: `{"user":{"email":"<email>"}}`

### 6. Search
Request: `?q=`
Response: `{"status":"success","data":[{"id":1,"name":"Apple Juice (1000ml)","price":1.99}]}`

### 7. Product details
Request: `/api/Products/1`
Response: `{"status":"success","data":{"id":1,"name":"Apple Juice (1000ml)","price":1.99}}`

### 8. View basket
Request: `/rest/basket/8`
Response: `{"status":"success","data":{"id":8,"UserId":31,"coupon":null,"Products":[]}}`

### 9. Add to basket
Request: `{"ProductId":1,"BasketId":"8","quantity":1}`
Response: `{"status":"success","data":{"id":13,"ProductId":1,"BasketId":"8","quantity":1}}`

### 10. List addresses
Request: no body
Response: `{"status":"success","data":[]}`

### 11. Add address
Request: `{"country":"South Africa","fullName":"Test User","mobileNum":200000000,"zipCode":"2000","streetAddress":"1 Test Street","city":"Johannesburg","state":"Gauteng"}`
Response: `{"status":"success","data":{"id":10,"UserId":31}}`

### 12. View address
Request: `/api/Addresss/10`
Response: `{"status":"success","data":{"id":10,"UserId":31,"city":"Johannesburg"}}`

### 13. Delivery options
Request: no body
Response: `{"status":"success","data":[{"id":3,"name":"Standard Delivery","price":0,"eta":5}]}`

### 14. Wallet balance
Request: no body
Response: `{"status":"success","data":0}`

### 15. Add card
Request: `{"fullName":"Test User","cardNum":"<16 digits>","expMonth":"3","expYear":"2082"}`
Response: `{"status":"success","data":{"id":9,"UserId":31,"expMonth":3,"expYear":2082}}`

### 16. View card
Request: `/api/Cards/9`
Response: `{"status":"success","data":{"id":9,"cardNum":"************8765","expYear":2082}}`

### 17. Checkout
Request: `{"couponData":"bnVsbA==","orderDetails":{"paymentId":"9","addressId":"10","deliveryMethodId":"3"}}`
Response: `{"orderConfirmation":"<orderId>"}`

### 18. Track order
Request: `/rest/track-order/<orderId>`
Response: `{"status":"success","data":[{"orderId":"<orderId>","totalPrice":1.99,"delivered":false}]}`

## AI use
Claude (AI) generated this inventory from my HAR capture. How I checked it: I ran the Postman collection and code API tests against my local Juice Shop and reviewed the failures. Rows not marked verified have not had their authentication requirement checked.
