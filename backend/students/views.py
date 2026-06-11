from django.http import JsonResponse
from .models import Student


def student_list(request):
    students = Student.objects.all()

    data = []

    for student in students:
        data.append({
            "id": student.id,
            "admission_no": student.admission_no,
            "roll_no": student.roll_no,
            "student_name": student.student_name,
            "father_name": student.father_name,
            "gender": student.gender,
        })

    return JsonResponse(data, safe=False)