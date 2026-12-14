---
title: Billing
description: Биллинг, тарифы, начисления и сверка
---

# Billing

**Владелец:** `team-billing` · **Стек:** TypeScript, PostgreSQL, Kafka

Billing рассчитывает стоимость потребления, формирует начисления и передаёт их
в бухгалтерский учёт. Сервис работает в двух режимах: онлайн-расчёт по событиям
и ежедневная пакетная сверка.

## Ключевые характеристики

| Параметр | Значение |
| --- | --- |
| Ответственность | тарифы, начисления, сверка |
| Хранилище | PostgreSQL (`billing`) |
| Брокер | Kafka, топики `billing.charges.v1`, `payments.events.v1` |
| Периодичность сверки | ежедневно, 02:00 MSK |
| SLO | 99,9% успешных расчётов, задержка события < 5 с |

## Поток начисления

```plantuml title="Начисление по событию"
@startuml
autonumber
queue "payments.events.v1" as payments
participant "Billing Worker" as worker
database "PostgreSQL" as db

payments -> worker : payment.succeeded
worker -> db : выбор тарифа и лимитов
worker -> db : запись charge (идемпотентно по eventId)
worker -> payments : commit offset
@enduml
```

## Взаимодействие с Payments

Billing подписан на `payments.events.v1` и не вызывает Payments синхронно.
Каждое событие содержит `paymentId`, `amount`, `currency`, `occurredAt`.
Идемпотентность обеспечивается уникальным индексом по `eventId`.

:::note
Стоимость рассчитывается по тарифу, действующему на момент `occurredAt`, а не
на момент обработки события. Это важно при переигрывании партиций.
:::

## Ссылки

- [Архитектура и данные](./architecture.md)
- [Billing API](/api/billing)
