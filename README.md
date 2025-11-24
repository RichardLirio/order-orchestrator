# 📦 Order Orchestrator (Backend Challenge)

Aplicação backend para orquestração de pedidos, focada em assincronismo, resiliência e arquitetura limpa usando NestJS.

## 🛠️ Stack Tecnológica

* **Framework:** NestJS
* **Database:** PostgreSQL (via TypeORM)
* **Queue/Cache:** Redis (via Bull)
* **Language:** TypeScript
* **Infrastructure:** Docker & Docker Compose

## 🚀 Como Rodar o Projeto

### 1. Pré-requisitos
Certifique-se de ter instalado:
* Docker & Docker Compose
* Node.js (LTS)

### 2. Configuração do Ambiente
Crie um arquivo `.env` na raiz do projeto (baseado no exemplo abaixo):

```env
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=desafio_user
DB_PASSWORD=desafio_password
DB_NAME=orders_db
DB_SYNCHRONIZE=false # Usamos migrations
REDIS_HOST=localhost
REDIS_PORT=6379
EXCHANGE_API_URL=[https://economia.awesomeapi.com.br/last/USD-BRL](https://economia.awesomeapi.com.br/last/USD-BRL)