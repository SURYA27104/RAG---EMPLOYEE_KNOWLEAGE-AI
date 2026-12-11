# AI Employee Assistant

An AI-powered employee assistant that helps employees find company information, understand internal policies, and access department-specific knowledge through a Retrieval-Augmented Generation (RAG) system.

## Features

- **AI-powered chat:** Ask questions about company policies and internal documents.
- **RAG-based retrieval:** Retrieves relevant information from the knowledge base before generating responses.
- **Role-based access control:** Controls document access according to employee roles and departments.
- **Document upload:** Supports PDF, DOCX, and TXT documents.
- **Source attribution:** Provides document references alongside responses.
- **Employee authentication:** Provides authenticated access to the assistant.
- **Department-specific knowledge:** Supports company-wide and department-specific information.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Python, FastAPI |
| LLM | Groq – openai/gpt-oss-120b |
| RAG Framework | LangChain |
| Vector Database | ChromaDB |
| Embedding Model | sentence-transformers/all-MiniLM-L6-v2 |
| Database | SQLite |
| Document Processing | PyPDF, python-docx |

## Project Structure

```text
advanced-rag-application/
│
├── backend/
│   └── app/
│       ├── auth/
│       ├── database/
│       ├── knowledge.py
│       └── main.py
│
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
│
├── data/
│   ├── chroma/
│   ├── documents/
│   └── employee_assistant.db
│
├── .env.example
├── .gitignore
├── README.md
└── requirements.txt
```

*Local database files, vector-store data, and uploaded documents are excluded from Git.*

## Installation and Setup

### 1. Clone the repository

```bash
git clone <your-github-repository-url>
cd advanced-rag-application
```

### 2. Create and activate a Python virtual environment

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### 3. Install backend dependencies

```powershell
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a template.

Add your Groq API key:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
```

Never commit your actual `.env` file or API key.

### 5. Initialize the database

```powershell
cd backend
python -m app.database.init_db
python -m app.database.seed_admin
```

Follow the project's configured admin-seeding process.

### 6. Start the backend

From the `backend` directory:

```powershell
python -m uvicorn app.main:app --reload
```

Backend URL: http://127.0.0.1:8000

API documentation: http://127.0.0.1:8000/docs

### 7. Start the frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the local frontend URL displayed by Vite, usually http://localhost:5173.

## RAG Workflow

1. An administrator or authorized user uploads a supported document.
2. The document is processed and split into smaller text chunks.
3. Hugging Face embeddings convert the chunks into vector representations.
4. ChromaDB stores the document vectors and metadata.
5. An employee submits a question through the chat interface.
6. The system applies role-based access filtering and retrieves relevant context.
7. The retrieved context is passed to the Groq language model.
8. The assistant generates a response with relevant source attribution.

## Role-Based Knowledge Access

The application supports different knowledge access levels:

- **Admin:** Access to all permitted knowledge, including restricted role-specific documents.
- **Manager:** Access to company-wide, own-department, and manager-specific knowledge.
- **HR:** Access to company-wide, HR department, and HR-specific knowledge.
- **Employee:** Access to company-wide and own-department knowledge.

Access is enforced by the backend during document retrieval.

## Project Status

The application has been developed and tested locally. Functional checks have covered authentication, document upload, RAG retrieval, source attribution, and role-based document access.

This project is currently intended for local development and demonstration. It has not undergone a formal security audit or production deployment review.

## Future Improvements

- Enhanced document management.
- Improved retrieval and response quality.
- Additional employee workflow integrations.
- Production deployment and security hardening.
- Expanded evaluation and monitoring.

## Author

Developed as an AI and Machine Learning project.
