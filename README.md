# Bistro POS - Frontend Application

This directory contains the user interface and client logic for the **Bistro POS System**. Built with React and Vite.

## 🚀 Quick Start

1. Install all dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

3. Ensure the **Backend** server is also running simultaneously so that the React app can communicate with PostgreSQL.

## 🗺️ Key Features

- **Authentication Context:** Uses `AuthContext` to manage secure session state globally.
- **Custom Axios API:** All server calls strictly point to the backend via `src/api.js` using `127.0.0.1` instead of generic localhost to prevent network timeout issues.
- **Component-Based Architecture:** Reusable modules like `Signup`, `Login`, and `Dashboard`. Cart arrays are robustly mapped with immediate `price * quantity` rendering!

> **Note:** The full project setup details, database initialization, and feature documentation are placed in the root directory `README.md`.
