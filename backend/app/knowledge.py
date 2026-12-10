
from functools import lru_cache
from pathlib import Path

from langchain_chroma import Chroma
from langchain_core.documents import Document
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

PROJECT_ROOT = Path(__file__).resolve().parents[2]

CHROMA_DIR = PROJECT_ROOT / "data" / "chroma"
COLLECTION_NAME = "company_knowledge"


# --------------------------------------------------
# HUGGING FACE EMBEDDINGS
# --------------------------------------------------

@lru_cache(maxsize=1)
def get_embeddings() -> HuggingFaceEmbeddings:
    return HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-MiniLM-L6-v2",
        model_kwargs={"device": "cpu"},
        encode_kwargs={"normalize_embeddings": True},
    )


# --------------------------------------------------
# CHROMADB VECTOR STORE
# --------------------------------------------------

def get_vector_store() -> Chroma:
    CHROMA_DIR.mkdir(parents=True, exist_ok=True)

    return Chroma(
        collection_name=COLLECTION_NAME,
        persist_directory=str(CHROMA_DIR),
        embedding_function=get_embeddings(),
    )


# --------------------------------------------------
# DOCUMENT SPLITTING AND STORAGE
# --------------------------------------------------

def split_and_store(text: str, metadata: dict) -> int:
    text = text.strip()

    if not text:
        return 0

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=800,
        chunk_overlap=120,
        add_start_index=True,
    )

    documents = splitter.create_documents(
        [text],
        metadatas=[metadata],
    )

    if not documents:
        return 0

    store = get_vector_store()

    # Replace existing chunks having the same source filename.
    source = metadata.get("source")

    if source:
        store._collection.delete(
            where={"source": source}
        )

    store.add_documents(documents)

    return len(documents)


# --------------------------------------------------
# ROLE-BASED ACCESS FILTER
# --------------------------------------------------

def make_access_filter(
    role: str,
    department: str | None,
) -> dict | None:

    role = (role or "").strip().lower()

    department = (
        department.strip()
        if isinstance(department, str)
        else None
    )

    # --------------------------------------------------
    # ADMIN
    # --------------------------------------------------

    if role == "admin":
        # Admin can access all documents.
        return None

    # --------------------------------------------------
    # MANAGER
    # --------------------------------------------------

    if role == "manager":

        if not department:
            raise ValueError(
                "Manager department is required."
            )

        return {
            "$or": [
                {
                    "scope": "company"
                },
                {
                    "$and": [
                        {"scope": "department"},
                        {"department": department}
                    ]
                },
                {
                    "audience_role": "manager"
                }
            ]
        }

    # --------------------------------------------------
    # HR
    # --------------------------------------------------

    if role == "hr":

        return {
            "$or": [
                {
                    "scope": "company"
                },
                {
                    "$and": [
                        {"scope": "department"},
                        {"department": "HR"}
                    ]
                },
                {
                    "audience_role": "hr"
                }
            ]
        }

    # --------------------------------------------------
    # EMPLOYEE
    # --------------------------------------------------

    if role == "employee":

        if not department:
            raise ValueError(
                "Employee department is required."
            )

        return {
            "$or": [
                {
                    "scope": "company"
                },
                {
                    "$and": [
                        {"scope": "department"},
                        {"department": department}
                    ]
                }
            ]
        }

    # --------------------------------------------------
    # UNKNOWN ROLE
    # --------------------------------------------------

    raise ValueError(
        f"Unsupported employee role: {role}"
    )


# --------------------------------------------------
# RETRIEVE RELEVANT DOCUMENTS
# --------------------------------------------------

def retrieve_context(
    question: str,
    department: str | None,
    k: int = 4,
    role: str = "employee",
) -> list[Document]:

    store = get_vector_store()

    access_filter = make_access_filter(
        role=role,
        department=department,
    )

    search_options = {
        "k": k
    }

    # Admin has unrestricted access.
    # All other roles must use their access filter.
    if access_filter is not None:
        search_options["filter"] = access_filter

    results = store.similarity_search(
        question,
        **search_options,
    )

    return results
