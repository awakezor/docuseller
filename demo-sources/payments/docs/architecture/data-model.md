---
title: Модель данных
description: Таблицы Payments в DBML и правила связей
---

# Модель данных

Схема описана в DBML прямо в документации. Блок ниже рендерится в портале как
ER-представление с PK/FK-бейджами; исходник доступен под диаграммой.

```dbml title="Payments: основная схема"
Table users {
  id uuid [pk]
  email varchar [unique, not null]
  locale varchar [not null, default: 'ru-RU']
  createdAt timestamptz [not null]

  Note: 'Пользователи, инициирующие платежи'
}

Table payment_intents {
  id uuid [pk]
  userId uuid [not null]
  amount numeric(18, 2) [not null]
  currency varchar(3) [not null]
  status varchar(32) [not null]
  idempotencyKey varchar(128) [unique]
  provider varchar(32)
  providerPaymentId varchar(128) [unique]
  createdAt timestamptz [not null]
  updatedAt timestamptz [not null]
}

Table payment_events {
  id bigint [pk, increment]
  paymentId uuid [not null]
  type varchar(64) [not null]
  payload jsonb [not null]
  occurredAt timestamptz [not null]

  indexes {
    (paymentId, occurredAt)
  }
}

Table refunds {
  id uuid [pk]
  paymentId uuid [not null]
  amount numeric(18, 2) [not null]
  reason varchar(256)
  status varchar(32) [not null]
  createdAt timestamptz [not null]
}

Ref: payment_intents.userId > users.id
Ref: payment_events.paymentId > payment_intents.id
Ref: refunds.paymentId > payment_intents.id
```

## Правила

- `payment_intents.status` — конечный автомат: `created → processing → succeeded`
  либо `processing → failed`. Переходы пишутся в `payment_events`.
- Сумма и валюта фиксируются в момент создания и не меняются при возвратах.
- `refunds.amount` в сумме не превышает исходный платёж; контроль — на уровне
  домена и триггера в БД.
- `payment_events.payload` — версионируемый JSON, схема публикуется в Kafka
  registry.
