# Folio — Cloud-Based Digital Library

Folio is a responsive digital-library demo based on the project presentation and abstract. Readers can search the collection, borrow and return books, review their reading history, and explore recommendations. Admin tools manage the catalog, and a separate page explains the AWS reference architecture.

The app runs locally with a React + TypeScript frontend and a Spring Boot API. **All AWS services are simulated; no AWS account, credentials, or cloud resources are used.** Library data is stored in local JSON files.

## Run locally

Requirements: Node.js 22+, Java 17+, and Maven 3.9+.

Start the API in one terminal:

```powershell
cd backend
mvn spring-boot:run
```

Start the website in a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the frontend terminal (normally `http://localhost:5173`). Vite proxies `/api` requests to `http://localhost:8080`.

To run the checks:

```powershell
cd frontend
npm run build
```

```powershell
cd backend
mvn test
```

## Run with Docker

From the repository root:

```powershell
docker compose up --build
```

Open `http://localhost:3000`. The API is also available on port `8080`. The Compose setup mounts `backend/data` into the API container, so demo catalog and loan changes persist as JSON on the host.

## Features

- Search books by title, author, and category; filter by genre and see live availability.
- Issue and return books, with a 14-day due date and a reader's borrowing history.
- Recommendations ordered by the reader's previously borrowed categories and book ratings.
- Admin catalog operations: add, edit, and remove titles.
- A cloud-demo dashboard with reference architecture, simulated metrics, and sample events.
- Responsive layout using the requested paper, blue, amber, and crimson palette.

## AWS service substitutes

The presentation names **seven AWS services**. The abstract lists those same seven, plus IAM, Internet Gateway, and Security Groups as supporting infrastructure concepts.

| AWS item | Local substitute | Where to inspect |
|---|---|---|
| Amazon EC2 | Reference compute status; no virtual machines are created | `backend/data/aws/services.json`, `backend/data/aws/infrastructure.json` |
| EC2 Auto Scaling | Illustrative capacity settings; no scaling runs | `backend/data/aws/services.json`, `backend/data/aws/infrastructure.json` |
| Application Load Balancer | Reference request-flow entry; local dev uses Vite proxy / Docker uses Nginx | `backend/data/aws/services.json`, `frontend/vite.config.ts`, `frontend/nginx.conf` |
| Amazon VPC | Reference subnets and security-group names only | `backend/data/aws/infrastructure.json` |
| Amazon RDS (MySQL) | Local JSON-backed catalog, reader, and loan data | `backend/data/books.json`, `backend/data/users.json`, `backend/data/loans.json` |
| Amazon S3 | Local CSS-generated book covers and sample object inventory | `backend/data/aws/s3-objects.json`, `frontend/src/styles.css` |
| Amazon CloudWatch | Static example metrics and logs, displayed on Cloud demo | `backend/data/aws/cloudwatch-metrics.json`, `backend/data/aws/cloudwatch-logs.json` |
| IAM, Internet Gateway, Security Groups | Supporting reference configuration only; not separately provisioned or called | `backend/data/aws/infrastructure.json` |

`backend/data/aws/services.json` is the dashboard's service inventory and links each item to its local mock data. Changes to books and loans are written back to their JSON files. These files are a single-process demo data store, not a production database.

## API overview

- `GET /api/books`, `POST /api/books`, `PUT /api/books/{id}`, `DELETE /api/books/{id}`
- `GET /api/reader`
- `GET /api/loans?borrowerId=reader-1001`
- `POST /api/loans/issue`, `POST /api/loans/{id}/return`
- `GET /api/recommendations?readerId=reader-1001`
- `GET /api/cloud/overview`

The included reader profile is a demo identity, not an authentication system. Do not use the sample data store or demo endpoints for production.
