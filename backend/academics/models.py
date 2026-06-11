from django.db import models


class AcademicSession(models.Model):
    name = models.CharField(max_length=20, unique=True)
    is_active = models.BooleanField(default=False)

    def __str__(self):
        return self.name


class Class(models.Model):
    name = models.CharField(max_length=50)

    def __str__(self):
        return self.name


class Section(models.Model):
    class_name = models.ForeignKey(
        Class,
        on_delete=models.CASCADE,
        related_name="sections"
    )

    name = models.CharField(max_length=20)

    def __str__(self):
        return f"{self.class_name} - {self.name}"


class Subject(models.Model):
    class_name = models.ForeignKey(
        Class,
        on_delete=models.CASCADE
    )

    name = models.CharField(max_length=100)

    def __str__(self):
        return self.name