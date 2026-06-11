from django.http import JsonResponse
from .models import Student

def students_api(request):

    students = Student.objects.all()

    data = []

    for student in students:
        data.append({
            "id": student.id,
            "roll_no": student.roll_no,
            "name": student.name,
            "email": student.email
        })

    return JsonResponse(data, safe=False)