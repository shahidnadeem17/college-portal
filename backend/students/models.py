from django.db import models
from academics.models import AcademicSession, Class, Section


class Student(models.Model):

    GENDER_CHOICES = [
        ('Male', 'Male'),
        ('Female', 'Female'),
    ]

    admission_no = models.CharField(max_length=20, unique=True)
    roll_no = models.CharField(max_length=20)

    student_name = models.CharField(max_length=100)
    father_name = models.CharField(max_length=100)

    gender = models.CharField(
        max_length=10,
        choices=GENDER_CHOICES
    )

    date_of_birth = models.DateField()

    mobile = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)

    session = models.ForeignKey(
        AcademicSession,
        on_delete=models.PROTECT
    )

    student_class = models.ForeignKey(
        Class,
        on_delete=models.PROTECT
    )

    section = models.ForeignKey(
        Section,
        on_delete=models.PROTECT
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.admission_no} - {self.student_name}"