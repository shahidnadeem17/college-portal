# College Attendance & Academic Performance Portal

A modern, high-performance web portal built for **IMPC H-8/2** to manage student academic records, class attendance, and disciplinary history.

## Table of Contents
- [Overview](#overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Database Configuration](#database-configuration)
- [Deployment on impch8.edu.pk](#deployment-on-impch8edupk)
- [Publishing to GitHub](#publishing-to-github)
- [Credits](#credits)

---

## Overview

The portal serves three main user groups:
1. **Students**: View their dashboard, detailed attendance, exam results, and any active disciplinary warnings.
2. **Teachers**: Mark attendance, enter exam grades, view class rosters, and log disciplinary infractions.
3. **Administrators**: Manage teachers, students, classes, subjects, disciplinary records, and view high-level academic reports.

---

## Key Features

- **Compulsory Attendance Warning System**:
  - **Warning 1**: Attendance below 75%
  - **Warning 2**: Attendance below 70%
  - **Warning 3**: Attendance below 65%
  - **Warning 4 & Struck-Off**: Attendance below 60%
- **Disciplinary Struck-Off System**: Automatic struck-off warning on the 4th disciplinary violation.
- **Reporting & Analytics**:
  - Student-wise weekly, monthly, and complete sessional attendance comparison.
  - Individual and whole-class master reports for Weekly, Monthly, Sendup, and Preboard exams.
- **Interactive UI**: Dark/Light mode, clean cards, and responsive Chart.js analytics.

---

## Technology Stack

- **Frontend**: HTML5, Vanilla CSS, JavaScript, Chart.js, Font Awesome.
- **Backend**: Django 6.0+, Django REST Framework (DRF), django-filter.
- **Database**: PostgreSQL (Production) / SQLite3 (Development).

---

## System Architecture

```
college-portal/
├── frontend/             # Standalone static frontend for GitHub Pages/local use
│   ├── index.html        # Main HTML file (loads api.js, then app.js)
│   ├── style.css         # UI Design tokens & CSS theme styles
│   ├── app.js            # Frontend core logic & local localStorage database
│   └── api.js            # Django API integration layer
└── backend/              # Django backend service
    ├── backend/          # Django settings & URL routing
    ├── core/             # Base app rendering templates & handling endpoints
    ├── templates/        # Production templates (index.html using {% static %})
    ├── static/           # Backend static assets (css/style.css, js/app.js, js/api.js)
    └── (apps)/           # academics, accounts, attendance, discipline, examinations, reports, students
```

---

## Database Configuration

The backend is configured to use **PostgreSQL** by default in production. You can configure your local credentials in `backend/backend/settings.py`:

```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'college_portal',
        'USER': 'postgres',
        'PASSWORD': 'YOUR_PASSWORD',
        'HOST': 'localhost',
        'PORT': '5432',
    }
}
```

### Falling Back to SQLite
If you want to use SQLite for development, update `settings.py`:
```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}
```

---

## Deployment on impch8.edu.pk

To deploy the full-stack application (Django + PostgreSQL) on the college domain:

1. **Install Dependencies**:
   ```bash
   pip install django djangorestframework django-filter psycopg2
   ```
2. **Database Setup**:
   Create a PostgreSQL database named `college_portal`.
3. **Run Migrations**:
   ```bash
   python manage.py migrate
   ```
4. **Collect Static Files**:
   ```bash
   python manage.py collectstatic
   ```
5. **Configure Web Server**:
   Point your web server (Nginx/Apache/IIS) reverse proxy to your WSGI application server (e.g., Gunicorn or uWSGI) running on port `8000`.
6. **Domain Mapping**:
   Configure DNS A/AAAA records for `impch8.edu.pk` to point to the server's public IP address.

---

## Publishing to GitHub

To share your work and host the static frontend on **GitHub Pages**:

1. **Initialize Git & Commit**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit of College Attendance & Performance Portal"
   ```
2. **Push to GitHub**:
   Create a repository on GitHub and link it:
   ```bash
   git remote add origin https://github.com/yourusername/college-portal.git
   git branch -M main
   git push -u origin main
   ```
3. **Enable GitHub Pages**:
   - Go to your repository settings on GitHub.
   - Go to **Pages** in the sidebar.
   - Under **Build and deployment**, select **Deploy from a branch** and choose `main` branch with directory `/frontend`.
   - Click **Save**.

---

## Credits

Developed by **M. Shahid Nadeem**, Department of Mathematics, IMPC H-8/2.
