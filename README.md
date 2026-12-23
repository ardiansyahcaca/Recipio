# Recipio

### Discover, Cook, and Enjoy.

Recipio is a modern mobile application designed to make discovering recipes and cooking more practical, interactive, and enjoyable.

Explore a variety of meals, discover new ingredients, follow step-by-step cooking instructions, and organize your grocery shopping — all in one application.

---

## Features

### Home
- Discover featured and popular recipes.
- Browse food categories.
- Explore random recipes.
- Access recently viewed recipes.
- Quickly access favorite meals.

### Explore
- Search recipes by name.
- Browse recipes by category.
- Find recipes based on ingredients.
- Explore recipes through a visual grid layout.

### Recipe Details
- View detailed recipe information.
- Explore food photography.
- See ingredients and measurements.
- Read cooking instructions.
- Access available YouTube tutorials.
- Save and share recipes.

### Cooking Mode
- Follow step-by-step cooking instructions.
- Navigate between cooking steps.
- Track cooking progress.
- Use an integrated cooking timer.
- Enjoy smooth transitions throughout the cooking process.

### Saved Recipes
- Save favorite recipes.
- Manage saved collections.
- Access favorite recipes anytime.

### Shopping List
- Add ingredients manually.
- Import ingredients from recipes.
- Track purchased ingredients.
- Manage grocery shopping lists.

### Profile
- View personal cooking statistics.
- Track cooking history.
- Manage application preferences.
- Explore information about Recipio.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| React Native | Mobile application framework |
| Expo | Development and build platform |
| TypeScript | Type-safe development |
| Expo Router | File-based navigation |
| React Native Reanimated | Animations |
| Expo Image | Image rendering |
| AsyncStorage | Local data persistence |
| TheMealDB API | Recipe data source |

---

## API Integration

Recipio uses [TheMealDB API](https://www.themealdb.com/api.php) as its primary recipe data provider.

**Base URL**

```text
https://www.themealdb.com/api/json/v1/1/
```

### Available Endpoints

| Endpoint | Description |
|---|---|
| `/search.php?s={query}` | Search recipes |
| `/lookup.php?i={id}` | Get recipe details |
| `/categories.php` | Get food categories |
| `/filter.php?c={category}` | Filter by category |
| `/filter.php?i={ingredient}` | Filter by ingredient |
| `/random.php` | Get a random recipe |

Recipe information may include meal names, images, categories, origins, ingredients, measurements, cooking instructions, and YouTube links when available.

---

## Design Philosophy

Recipio follows a modern, minimal, and photography-focused design approach.

- Warm cream and off-white backgrounds.
- Dark charcoal typography.
- Terracotta and orange accents.
- Clean layouts and consistent spacing.
- Rounded cards and subtle shadows.
- Smooth and purposeful animations.
- Food photography as a central visual element.

The goal is to create a comfortable and enjoyable cooking experience without unnecessary visual distractions.

---

## Screenshots

<img width="786" height="1600" alt="WhatsApp Image 2026-12-23 at 1 28 23 PM" src="https://github.com/user-attachments/assets/70116634-1b9d-4549-8256-43345f5497c3" />


## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- Expo Go on your Android device
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/ardiansyahcaca/Recipio.git
```

### 2. Navigate to the Project

```bash
cd Recipio
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npx expo start
```

### 5. Run on Android

Scan the QR code displayed in your terminal using Expo Go to open the application on your Android device.

---

## Project Structure

```text
Recipio/
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx
│   │   ├── explore.tsx
│   │   ├── saved.tsx
│   │   ├── shopping.tsx
│   │   └── profile.tsx
│   ├── recipe/
│   └── cooking/
│
├── src/
│   ├── components/
│   ├── services/
│   ├── types/
│   ├── hooks/
│   ├── context/
│   ├── constants/
│   └── utils/
│
├── assets/
├── app.json
├── package.json
└── tsconfig.json
```

The actual project structure may evolve as development progresses.

---

## Data Persistence

Recipio uses AsyncStorage to store user data locally on the device, including:

- Favorite recipes.
- Shopping list.
- Recently viewed recipes.
- Cooking history.
- User preferences.

This allows supported personal data to remain available after closing and reopening the application.

---

## Download

Looking for the Android application?

Visit the [Releases](https://github.com/ardiansyahcaca/Recipio/releases) page to find available APK builds.

---

## Developer

**Ardiansyah Caca**

A Software Engineering student passionate about web development, mobile applications, digital design, and photography.

GitHub: [@ardiansyahcaca](https://github.com/ardiansyahcaca)

---

## License

This project is distributed under the license included in this repository.

---

<p align="center">
  Made with care.
  <br />
  <strong>Recipio — Discover, Cook, and Enjoy.</strong>
</p>
