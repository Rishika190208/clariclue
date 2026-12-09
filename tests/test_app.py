import io

import pytest

import main


@pytest.fixture()
def client(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    main.app.config.update(TESTING=True)
    with main.app.test_client() as test_client:
        yield test_client


def test_health_check_is_json_and_has_security_headers(client):
    response = client.get("/healthz")
    assert response.status_code == 200
    assert response.get_json() == {"status": "ok"}
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"


def test_home_page_loads_without_account_gate(client):
    response = client.get("/")
    assert response.status_code == 200
    assert b"ClariClue" in response.data
    assert b"Notice lab" in response.data


def test_sample_endpoint_returns_known_sample(client):
    response = client.get("/api/sample?id=placement")
    assert response.status_code == 200
    assert response.get_json()["mode"] == "student"
    assert "FICTIONAL DEMO SAMPLE" in response.get_json()["text"]


def test_unknown_sample_returns_404(client):
    assert client.get("/api/sample?id=unknown").status_code == 404


def test_health_and_sample_dont_expose_api_key(client):
    assert b"GEMINI_API_KEY" not in client.get("/healthz").data
    assert b"GEMINI_API_KEY" not in client.get("/api/sample?id=water").data


def test_cross_origin_analysis_is_rejected(client):
    response = client.post("/api/analyze", json={"notice": "A" * 60}, headers={"Origin": "https://attacker.example"})
    assert response.status_code == 403


def test_non_object_json_is_rejected_cleanly(client):
    response = client.post("/api/analyze", json=["not", "an", "object"])
    assert response.status_code == 400
    assert "JSON object" in response.get_json()["error"]


def test_short_notice_is_rejected(client):
    response = client.post("/api/analyze", json={"notice": "too short"})
    assert response.status_code == 400


def test_quote_verification_marks_supported_and_unsupported():
    result = main.verify_quotes({"facts": [
        {"statement": "Deadline is June 30", "evidence": "by 30 June 2027"},
        {"statement": "Unstated claim", "evidence": "Apply today"},
    ]}, "Applications close by 30 June 2027.")
    assert [fact["supported"] for fact in result["facts"]] == [True, False]
    assert result["verified_count"] == 1
    assert result["review_count"] == 1


@pytest.mark.parametrize("quote,expected", [
    ("30 June 2027", "2027-06-30"),
    ("June 30, 2027", "2027-06-30"),
    ("2027-06-30", "2027-06-30"),
    ("31 February 2027", None),
])
def test_date_extraction(quote, expected):
    value = main.date_in_quote(quote)
    assert value.isoformat() if value else None == expected


def test_deadline_requires_matching_source_quote():
    result = main.validate_deadline({
        "deadline_iso": "2027-06-30", "deadline_evidence": "by 30 June 2027"
    }, "Submit by 30 June 2027.")
    assert result["deadline_verified"] is True
    assert result["deadline_iso"] == "2027-06-30"
    rejected = main.validate_deadline({
        "deadline_iso": "2027-06-30", "deadline_evidence": "by 30 June 2027"
    }, "The date is 1 July 2027.")
    assert rejected["deadline_verified"] is False
    assert rejected["deadline_iso"] == ""


def test_demo_notice_returns_reviewable_structured_output(client):
    sample = main.SAMPLES["water"]
    response = client.post("/api/analyze", json={
        "notice": sample["text"], "sample_id": "water", "mode": "general"
    })
    assert response.status_code == 200
    result = response.get_json()
    assert result["demo"] is True
    assert result["verified_count"] > 0
    assert result["deadline_verified"] is False


def test_invalid_upload_signature_is_rejected(client):
    response = client.post("/api/analyze", data={
        "notice": "A complete enough notice text with more than forty characters.",
        "files": (io.BytesIO(b"not a real PDF"), "notice.pdf"),
    }, content_type="multipart/form-data")
    assert response.status_code == 400
    assert "does not match" in response.get_json()["error"]


def test_non_utf8_text_upload_is_rejected(client):
    response = client.post("/api/analyze", data={
        "files": (io.BytesIO(b"\xff\xfe\xff"), "notice.txt"),
    }, content_type="multipart/form-data")
    assert response.status_code == 400
    assert "UTF-8" in response.get_json()["error"]


def test_unknown_upload_extension_is_rejected(client):
    response = client.post("/api/analyze", data={
        "files": (io.BytesIO(b"some content"), "notice.exe"),
    }, content_type="multipart/form-data")
    assert response.status_code == 400


def test_criteria_fit_only_compares_rules_with_quotes():
    criteria = [
        {"type": "education_level", "value": "undergraduate", "evidence": "undergraduate students"},
        {"type": "enrolled", "value": "yes", "evidence": "currently enrolled"},
        {"type": "minimum_marks", "value": 70, "operator": "gte", "evidence": "at least 70%"},
        {"type": "max_family_income", "value": 300000, "operator": "lt", "evidence": "income below 300000"},
        {"type": "graduation_year", "value": 2027, "evidence": "graduating in 2027"},
        {"type": "minimum_cgpa", "value": 7, "operator": "gte", "evidence": "CGPA 7 or higher"},
        {"type": "max_backlogs", "value": 0, "operator": "lte", "evidence": "no active backlogs"},
        {"type": "course", "value": "computer science or electronics", "evidence": "computer science or electronics"},
        {"type": "skill", "value": "python", "evidence": "python skills"},
        {"type": "location", "value": "pune", "evidence": "based in Pune"},
        {"type": "other", "value": "portfolio", "evidence": "submit a portfolio"},
        {"type": "minimum_marks", "value": 80, "evidence": "unsupported quote"},
    ]
    profile = {
        "education_level": "undergraduate", "enrolled": "yes", "marks": 76,
        "family_income": 250000, "graduation_year": 2027, "cgpa": 7.8,
        "backlogs": 0, "course": "B.Tech Computer Science", "skills": "Python, Java",
        "location": "Pune, Maharashtra",
    }
    result = main.score_criteria(criteria, profile, " ".join(c["evidence"] for c in criteria[:-1]))
    assert [row["status"] for row in result["criteria"][:-2]] == ["match"] * 10
    assert result["criteria"][-2]["status"] == "need_info"
    assert result["criteria"][-1]["status"] == "review"
    assert result["counts"]["review"] == 1


def test_same_origin_gemini_response_is_structured_and_verified(client, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    monkeypatch.setattr(main, "call_gemini", lambda *_: {
        "title": "Student grant", "category": "Scholarship", "summary": "A supported grant.",
        "deadline": "30 June 2027", "deadline_iso": "2027-06-30",
        "deadline_evidence": "Apply by 30 June 2027", "audience": "Undergraduates",
        "checklist": ["Submit application"],
        "criteria": [{"type": "minimum_marks", "value": 70, "operator": "gte", "label": "70% marks", "evidence": "at least 70%"}],
        "facts": [{"statement": "Deadline is June 30", "evidence": "Apply by 30 June 2027", "kind": "deadline"}],
        "contact": "Not stated", "caution": "Check the official notice.",
    })
    response = client.post("/api/analyze", json={
        "notice": "Students need at least 70% marks. Apply by 30 June 2027.",
        "mode": "student", "profile": {"marks": 76},
    }, headers={"Origin": "http://localhost"})
    result = response.get_json()
    assert response.status_code == 200
    assert result["demo"] is False
    assert result["deadline_verified"] is True
    assert result["facts"][0]["supported"] is True
    assert result["fit"]["criteria"][0]["status"] == "match"


def test_gemini_failure_returns_safe_error(client, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    monkeypatch.setattr(main, "call_gemini", lambda *_: (_ for _ in ()).throw(RuntimeError("secret details")))
    response = client.post("/api/analyze", json={"notice": "This notice contains enough text to meet minimum input size."})
    assert response.status_code == 502
    assert "secret details" not in response.get_data(as_text=True)
