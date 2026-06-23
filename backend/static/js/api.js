// ==========================================
// Django API Base URL
// ==========================================

const API_BASE_URL = window.location.origin.includes("127.0.0.1") || window.location.origin.includes("localhost") 
    ? "http://127.0.0.1:8000/api" 
    : "/api";

// ==========================================
// Students API
// ==========================================

async function loadStudents() {
    try {
        const response = await fetch(`${API_BASE_URL}/students/`);

        if (!response.ok)
            throw new Error("Unable to load students");

        const students = await response.json();

        console.log("Students received from Django:");
        console.table(students);

        return students;

    } catch (err) {
        console.error(err);
        return [];
    }
}