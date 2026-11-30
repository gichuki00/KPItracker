KPI Tracker (local)

FASTEST: double-click start-windows.bat (Windows) or start-mac-linux.command (Mac/Linux).
  Needs Python 3 (https://python.org). Your browser opens at http://localhost:8000.
MANUAL:   open a terminal in this folder and run:  python serve.py   (Windows: py serve.py)
NO PYTHON: double-click index.html (works too, but use the server if anything looks off).
           Or, with Node installed:  npx serve .

Sample data (Kaggle HR metrics, mock KPIs and 150 sample employees) loads on first run.
Data is stored in this browser (localStorage) on this computer only. Use Admin dashboard > Data tools
to reload or clear it. Needs internet for the chart library and font (cdnjs, Google Fonts).
Local mode has no login: everyone is treated as an admin, and the assistant is the keyword helper.
