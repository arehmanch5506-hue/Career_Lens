"""
Shared Skills Taxonomy, Synonyms, and Learning Resources Catalog
Used across Resume Parser, JD Analyzer, Semantic Matcher, and Skill Gap Analyzer.
"""

SKILL_ALIASES: dict[str, str] = {
    "py": "Python",
    "python3": "Python",
    "js": "JavaScript",
    "ts": "TypeScript",
    "reactjs": "React",
    "react.js": "React",
    "nodejs": "Node.js",
    "node": "Node.js",
    "nextjs": "Next.js",
    "fastapi": "FastAPI",
    "django": "Django",
    "flask": "Flask",
    "postgres": "PostgreSQL",
    "postgresql": "PostgreSQL",
    "mysql": "MySQL",
    "mongodb": "MongoDB",
    "sql": "SQL",
    "ml": "Machine Learning",
    "machine learning": "Machine Learning",
    "dl": "Deep Learning",
    "deep learning": "Deep Learning",
    "nlp": "Natural Language Processing",
    "natural language processing": "Natural Language Processing",
    "cv": "Computer Vision",
    "pytorch": "PyTorch",
    "tensorflow": "TensorFlow",
    "scikit-learn": "Scikit-learn",
    "sklearn": "Scikit-learn",
    "pandas": "Pandas",
    "numpy": "NumPy",
    "docker": "Docker",
    "k8s": "Kubernetes",
    "kubernetes": "Kubernetes",
    "aws": "AWS",
    "azure": "Azure",
    "gcp": "Google Cloud",
    "git": "Git",
    "github": "GitHub",
    "ci/cd": "CI/CD",
    "rest api": "REST APIs",
    "restful": "REST APIs",
    "graphql": "GraphQL",
    "tailwind": "Tailwind CSS",
    "tailwindcss": "Tailwind CSS",
    "html": "HTML",
    "css": "CSS",
    "java": "Java",
    "c++": "C++",
    "c#": "C#",
    "flutter": "Flutter",
    "dart": "Dart",
    "agile": "Agile",
    "scrum": "Scrum",
    "jira": "Jira",
    "linux": "Linux",
    "power bi": "Power BI",
    "tableau": "Tableau",
    "excel": "Excel",
    "figma": "Figma",
    "langchain": "LangChain",
    "llm": "Large Language Models",
    "transformers": "Hugging Face Transformers",
}

TECHNICAL_SKILLS: list[str] = sorted(set(SKILL_ALIASES.values()) | {
    "Python", "JavaScript", "TypeScript", "React", "Node.js", "FastAPI", "Django",
    "Flask", "PostgreSQL", "MySQL", "MongoDB", "SQL", "Machine Learning", "Deep Learning",
    "Natural Language Processing", "PyTorch", "TensorFlow", "Scikit-learn", "Pandas",
    "NumPy", "Docker", "Kubernetes", "AWS", "Azure", "Google Cloud", "Git", "CI/CD",
    "REST APIs", "Tailwind CSS", "HTML", "CSS", "Java", "C++", "Flutter", "Firebase", "Linux",
    "Data Analysis", "Statistics", "System Design", "Microservices", "Redis",
    "Unit Testing", "Pytest", "Elasticsearch", "Spark", "Hadoop", "Computer Vision",
    "Hugging Face Transformers", "Large Language Models", "Project Management",
})

SOFT_SKILLS: list[str] = [
    "Leadership",
    "Communication",
    "Teamwork",
    "Collaboration",
    "Problem Solving",
    "Critical Thinking",
    "Time Management",
    "Adaptability",
    "Stakeholder Management",
    "Mentoring",
    "Conflict Resolution",
    "Presentation",
    "Agile",
    "Project Management",
    "Cross-functional Collaboration",
]

SKILL_RESOURCES: dict[str, dict] = {
    "Python": {
        "description": "Core programming language for backend services, data science, and AI.",
        "resources": ["Python Official Docs", "Automate the Boring Stuff with Python", "Real Python Tutorials"],
        "project": "Build a CLI expense tracker or REST API service with FastAPI and unit tests.",
    },
    "SQL": {
        "description": "Structured Query Language for relational database querying and optimization.",
        "resources": ["SQLBolt Interactive Lessons", "Mode SQL Tutorial", "PostgreSQL Documentation"],
        "project": "Design a normalized 5-table e-commerce database and write analytical window-function queries.",
    },
    "PostgreSQL": {
        "description": "Production-grade open-source relational database with JSONB and indexing support.",
        "resources": ["PostgreSQL Official Tutorial", "Postgres Exercises (pgexercises.com)"],
        "project": "Migrate an app from SQLite to PostgreSQL with indexes and connection pooling.",
    },
    "Machine Learning": {
        "description": "Supervised and unsupervised learning algorithms for predictive modeling.",
        "resources": ["Andrew Ng Machine Learning Specialization", "Scikit-learn User Guide"],
        "project": "Train and evaluate a customer churn classifier with cross-validation and precision/recall metrics.",
    },
    "Natural Language Processing": {
        "description": "Text processing, TF-IDF, embeddings, and transformer models for language tasks.",
        "resources": ["Hugging Face NLP Course", "Speech and Language Processing (Jurafsky & Martin)"],
        "project": "Build a resume-to-job semantic matcher using TF-IDF and cosine similarity.",
    },
    "Docker": {
        "description": "Containerization platform for reproducible builds and deployments.",
        "resources": ["Docker Getting Started Guide", "Play with Docker"],
        "project": "Containerize a FastAPI + React full-stack app using Docker Compose.",
    },
    "React": {
        "description": "Component-based frontend library for building interactive web interfaces.",
        "resources": ["React Official Docs (react.dev)", "TypeScript + React Cheatsheet"],
        "project": "Build a responsive analytics dashboard with reusable chart and table components.",
    },
    "FastAPI": {
        "description": "High-performance Python web framework with automatic OpenAPI documentation.",
        "resources": ["FastAPI Official Tutorial", "TestDriven.io FastAPI Guide"],
        "project": "Create a JWT-authenticated REST API with Pydantic validation and pytest coverage.",
    },
    "AWS": {
        "description": "Cloud computing services including EC2, S3, RDS, and Lambda.",
        "resources": ["AWS Skill Builder", "AWS Cloud Practitioner Essentials"],
        "project": "Deploy a containerized backend on AWS ECS/EC2 with S3 file storage.",
    },
    "Leadership": {
        "description": "Guiding teams, owning deliverables, and mentoring junior contributors.",
        "resources": ["The Manager's Path", "Google re:Work Team Effectiveness Guide"],
        "project": "Lead a 3-4 person semester capstone sprint using GitHub Issues and weekly standups.",
    },
}


def canonicalize_skill(raw_skill: str) -> str:
    """Normalize a skill string to its canonical display name."""
    cleaned = raw_skill.strip()
    lower = cleaned.lower()
    if lower in SKILL_ALIASES:
        return SKILL_ALIASES[lower]
    for skill in TECHNICAL_SKILLS + SOFT_SKILLS:
        if skill.lower() == lower:
            return skill
    return cleaned.title() if len(cleaned) > 3 else cleaned.upper()
