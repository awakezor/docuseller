---
title: Компоненты и потоки
description: Архитектура сервиса Payments, диаграммы компонентов и последовательности
---

# Компоненты и потоки

Сервис собран как модульный монолит: доменная логика изолирована, а интеграции
вынесены в адаптеры. Ниже — карта компонентов и путь одного платежа.

## Карта компонентов

```plantuml title="Компоненты Payments"
@startuml
skinparam componentStyle rectangle
skinparam shadowing false

actor "Клиент" as client
component "API Gateway" as gw
component "Payments API" as api {
  component "Payment Intent" as intent
  component "Router" as router
  component "Status Sync" as sync
}
queue "Kafka\npayments.events.v1" as kafka
database "PostgreSQL" as db
cloud "PSP-провайдеры" as psp
component "Антифрод" as fraud
component "Billing" as billing

client --> gw : HTTPS
gw --> api : REST
api --> db : SQL
intent --> router
router --> fraud : HTTP
router --> psp : HTTPS
sync --> psp : HTTPS (polling)
api --> kafka : события
kafka --> billing : payment.succeeded
@enduml
```

## Путь платежа

```plantuml title="Создание платежа"
@startuml
autonumber
actor Клиент
participant "Payments API" as API
participant "Антифрод" as Fraud
participant "PSP" as PSP
queue "Kafka" as Kafka

Клиент -> API : POST /payments (Idempotency-Key)
API -> API : валидация и создание PaymentIntent
API -> Fraud : проверка риска
alt риск высокий
  Fraud --> API : reject
  API --> Клиент : 402 Payment Required
else риск приемлемый
  Fraud --> API : allow
  API -> PSP : создание платежа
  PSP --> API : providerPaymentId
  API -> Kafka : payment.created
  API --> Клиент : 201 Created
end
PSP -> API : webhook (статус)
API -> Kafka : payment.succeeded
@enduml
```

## Гарантии

- **Идемпотентность.** Повторный `POST /payments` с тем же `Idempotency-Key`
  возвращает исходный платёж и не создаёт новый.
- **At-least-once.** События публикуются с ключом `paymentId`, потребители
  обязаны быть идемпотентными.
- **Сверка статусов.** `Status Sync` раз в минуту сверяет «зависшие» платежи
  с провайдером.

## Связанные документы

- [Модель данных](./data-model.md)
- [REST API](/api/payments)
