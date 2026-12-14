---
title: История изменений
description: Версии Payments API и breaking changes
---

# История изменений

Формат — [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/),
версионирование — semver для API и внутренних контрактов.

## 1.4.0 — 2026-10-14

### Добавлено

- `POST /payments/{paymentId}/capture` — двухстадийная оплата.
- Поле `metadata` в `PaymentIntent` (до 20 пар ключ-значение).

### Изменено

- `GET /payments` по умолчанию сортирует по `createdAt desc`.

## 1.3.0 — 2026-08-02

### Добавлено

- Возвраты: `POST /payments/{paymentId}/refunds`.
- Событие `payment.refunded` в топике `payments.events.v1`.

## 1.2.1 — 2026-06-19

### Исправлено

- Повторный вебхук провайдера больше не создаёт дубликат `payment_events`.

## 1.2.0 — 2026-05-30

### Добавлено

- Заголовок `Idempotency-Key` обязателен для `POST /payments`.

### Удалено

- Поле `cardLast4` из публичного ответа (перенесено в `paymentMethod`).
  **Breaking change** для интеграций, читавших `cardLast4` напрямую.

## 1.1.0 — 2026-03-11

### Добавлено

- Поддержка СБП как провайдера.
- Health-check с проверкой доступности PSP.

## 1.0.0 — 2026-01-20

Первый публичный релиз API.
