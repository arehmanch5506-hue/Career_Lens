# Data Structures & Algorithms Used in CareerLens

This guide explains every **Data Structure** and **Algorithm** used across the CareerLens codebase, **where it is used**, **why it was chosen**, and its **Time & Space Complexity**—written for easy viva and project presentation.

---

## 1. Hash Maps / Dictionaries (`dict`)

A **Hash Map** stores `key -> value` pairs and provides **$O(1)$ average-time lookup**.

### Where Used in CareerLens
- **Skill Normalization (`SKILL_ALIASES` in [skills_catalog.py](file:///f:/AI_LABPROJ/backend/app/ai/skills_catalog.py)):** Maps abbreviations like `"py"` → `"Python"`, `"ml"` → `"Machine Learning"` in $O(1)$ time instead of scanning a long list with `if/elif`.
- **Section Heading Lookup (`SECTION_HEADERS` in [careerlens_ai_engine.py](file:///f:/AI_LABPROJ/backend/app/ai/careerlens_ai_engine.py)):** Maps varied resume headings (`"work history"`, `"internships"`) to canonical keys (`"experience"`).
- **Degree Hierarchy (`DEGREE_RANK` in [careerlens_ai_engine.py](file:///f:/AI_LABPROJ/backend/app/ai/careerlens_ai_engine.py)):** Maps degree keywords to numeric ranks (`"diploma": 1`, `"bachelor": 2`, `"master": 3`, `"phd": 4`) for instant comparison.
- **Action Verb Mapping (`ACTION_VERBS` in [careerlens_ai_engine.py](file:///f:/AI_LABPROJ/backend/app/ai/careerlens_ai_engine.py)):** Maps weak starters (`"worked on"`) to `(professional_verb, technical_verb)` tuples.
- **Sparse TF-IDF Vectors (`vec_a`, `vec_b` in `_compute_tfidf_similarity`):** Stores only non-zero term weights for a document instead of allocating a huge dense array.
- **Template Color Palettes (`TEMPLATE_PALETTES` in [exporter.py](file:///f:/AI_LABPROJ/backend/app/ai/exporter.py)):** Maps template names (`"oxford-executive"`, `"silicon-tech"`) to color dictionaries.

---

## 2. Hash Sets (`set`)

A **Hash Set** stores unique elements with **$O(1)$ average membership testing** and fast mathematical set operations (Union `|`, Intersection `&`, Difference `-`).

### Where Used in CareerLens
- **2-Column PDF Detection (`_extract_pdf` in [careerlens_ai_engine.py](file:///f:/AI_LABPROJ/backend/app/ai/careerlens_ai_engine.py)):**
  - Collects Y-coordinates of words on the left half (`left_tops`) and right half (`right_tops`).
  - Uses **Set Intersection** (`len(left_tops & right_tops) >= 4`) to detect if words appear side-by-side on the same horizontal lines.
- **Vocabulary Construction (`_compute_tfidf_similarity`):**
  - Uses **Set Union** (`vocab = set(doc_a) | set(doc_b)`) to build the unique vocabulary across Resume and Job Description.
- **Resume Version Diff (`compare_resumes` in [resumes.py](file:///f:/AI_LABPROJ/backend/app/routers/resumes.py)):**
  - `s2 - s1` (**Set Difference**) finds newly added skills.
  - `s1 - s2` (**Set Difference**) finds removed skills.
  - `s1 & s2` (**Set Intersection**) finds common skills.
- **Deduplication (`seen_skills`, `fonts_used`, `resume_skill_set`):** Prevents duplicate skills or font names from being processed twice.
- **Upload Extension Allowlist (`ALLOWED_EXTENSIONS` in [config.py](file:///f:/AI_LABPROJ/backend/app/core/config.py)):** $O(1)$ file type validation.

---

## 3. Dynamic Arrays / Lists (`list`) & Tuples (`tuple`)

A **Dynamic Array (`list`)** keeps elements in sequential order with $O(1)$ indexed access and $O(1)$ amortized append. A **Tuple (`tuple`)** is an immutable fixed sequence.

### Where Used in CareerLens
- **Ordered Text & Report Collections:** `pages_text`, `bullets`, `requirements`, `gaps`, `suggestions`, `timeline_data`, `CURATED_CAREER_ROLES`.
- **Immutable Constants (`tuple`):** `WEAK_STARTERS` and `standard_fonts` use tuples because they are read-only configuration constants.
- **2D Matrix / Heatmap (`heatmap` in `analyze_skill_gaps`):** Represents a 2D table of `4 statuses × 3 skill categories` (`technical`, `soft`, `certification`) for the Dashboard Skill Gap Heatmap.

---

## 4. Frequency Map (`collections.Counter`)

`Counter` is a specialized Hash Map for counting occurrences of items in **$O(n)$** time.

### Where Used in CareerLens
- **Term Frequency in TF-IDF (`_compute_tfidf_similarity` in [careerlens_ai_engine.py](file:///f:/AI_LABPROJ/backend/app/ai/careerlens_ai_engine.py)):**
  - `counts_a = Counter(doc_a)` and `counts_b = Counter(doc_b)` count every unigram and bigram in one linear pass ($O(n)$).

---

## 5. Graph / Adjacency Map (`RELATED_CLUSTERS`)

An **Adjacency Map** (`dict[str, set[str]]`) models relationships between connected nodes (skills) for $O(1)$ neighbor lookup.

### Where Used in CareerLens
- **Skill Relationship Graph (`RELATED_CLUSTERS` in [careerlens_ai_engine.py](file:///f:/AI_LABPROJ/backend/app/ai/careerlens_ai_engine.py)):**
  - Maps a skill like `"PostgreSQL"` to neighbors `{"SQL", "MySQL", "Database"}`.
  - When a required skill is not directly in the resume, `analyze_skill_gaps` checks its neighbors in the graph to classify it as **`partially_matched`** instead of completely **`missing`**.

---

## 6. Sorting Algorithms (Timsort — $O(n \log n)$)

Python's built-in `.sort()` and `sorted()` use **Timsort** (hybrid Merge Sort + Insertion Sort) with $O(n \log n)$ worst-case time.

### Where Used in CareerLens
- **2-Column OCR Spatial Reading Order (`_sort_ocr_boxes_reading_order` in [careerlens_ai_engine.py](file:///f:/AI_LABPROJ/backend/app/ai/careerlens_ai_engine.py)):**
  - Sorts bounding boxes by `(y_mid, x_min)` to reconstruct top-to-bottom, left-to-right reading order from raw OCR coordinates.
- **Role Readiness Ranking (`recommend_roles` in [careerlens_ai_engine.py](file:///f:/AI_LABPROJ/backend/app/ai/careerlens_ai_engine.py)):**
  - Sorts recommended career roles in descending order (`reverse=True`) by `readiness_score`.

---

## 7. Sliding Window (`_rate_buckets`)

A **Sliding Window** tracks timestamps within the last $W$ seconds to enforce rate limits without needing a database query.

### Where Used in CareerLens
- **API Rate Limiter (`rate_limit_middleware` in [main.py](file:///f:/AI_LABPROJ/backend/app/main.py)):**
  - `_rate_buckets: dict[str, list[float]]` stores request timestamps per client IP.
  - On each request, timestamps older than `60.0` seconds are pruned; if `len(bucket) >= 180`, HTTP `429` is returned.

---

## 8. Relational Database Trees & B-Tree Indexes (SQLite / PostgreSQL)

Databases use **B-Tree / B+Tree Indexes** to make lookups and range queries $O(\log n)$ instead of $O(n)$ full table scans.

### Where Used in CareerLens
- **17 Normalized Tables ([models.py](file:///f:/AI_LABPROJ/backend/app/models/models.py), [schema.sql](file:///f:/AI_LABPROJ/backend/database/schema.sql)):**
  - Primary keys (`id`), unique email index (`users.email`), foreign key relationships (`ON DELETE CASCADE`), and composite indexes (`ix_resumes_user_created`, `ix_analyses_user_created`).

---

## Quick Viva Summary Table

| Data Structure / Algorithm | Where Used | Operation | Time Complexity |
| :--- | :--- | :--- | :--- |
| **Hash Map (`dict`)** | `SKILL_ALIASES`, `DEGREE_RANK`, TF-IDF vectors | Key lookup / insert | $O(1)$ avg |
| **Hash Set (`set`)** | 2-column detection, `vocab`, `compare_resumes` | Union / Intersection / Diff | $O(\min(A, B))$ / $O(A+B)$ |
| **Dynamic Array (`list`)** | Sections, bullets, heatmap 2D grid, timelines | Append / Index | $O(1)$ amortized |
| **Frequency Map (`Counter`)** | TF-IDF word & bigram counting | Count all tokens | $O(n)$ |
| **Adjacency Map (`dict[str, set]`)** | `RELATED_CLUSTERS` skill graph | Neighbor skill check | $O(d)$ ($d$ = neighbors) |
| **Timsort (`sort` / `sorted`)** | OCR box ordering, role ranking | Sort $n$ items | $O(n \log n)$ |
| **Sliding Window** | `rate_limit_middleware` per-IP bucket | Prune & count 60s window | $O(k)$ ($k$ = requests/min) |
| **B-Tree Index** | SQLite / PostgreSQL `users`, `resumes`, `analyses` | Indexed query | $O(\log n)$ |
