---
title: Архитектура и данные
description: Схема БД и структура начислений Billing
---

# Архитектура и данные

## Схема БД

```dbml title="Billing: тарифы и начисления"
Table accounts {
  id uuid [pk]
  name varchar [not null]
  currency varchar(3) [not null]
  createdAt timestamptz [not null]
}

Table tariffs {
  id uuid [pk]
  code varchar(64) [unique, not null]
  pricePerUnit numeric(18, 6) [not null]
  unit varchar(32) [not null]
  validFrom timestamptz [not null]
  validTo timestamptz
}

Table charges {
  id uuid [pk]
  accountId uuid [not null]
  tariffId uuid [not null]
  eventId uuid [unique, not null]
  quantity numeric(18, 6) [not null]
  amount numeric(18, 2) [not null]
  occurredAt timestamptz [not null]
  createdAt timestamptz [not null]
}

Table invoices {
  id uuid [pk]
  accountId uuid [not null]
  periodStart date [not null]
  periodEnd date [not null]
  total numeric(18, 2) [not null]
  status varchar(32) [not null]
}

Ref: charges.accountId > accounts.id
Ref: charges.tariffId > tariffs.id
Ref: invoices.accountId > accounts.id
```

## Статусы инвойса

`draft → issued → paid` либо `draft → void`. Переход в `paid` фиксируется
платёжным событием из Payments, ручная правка статуса запрещена.

## Идемпотентность

`charges.eventId` — уникальный ключ события Kafka. Повторная обработка
партиции не создаёт дубликат начисления, а обновляет offset.
