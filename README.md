# 🗓️ Interactive 2026 Wall Calendar

A premium, high-fidelity wall calendar built with **Next.js**, **Tailwind CSS**, and **Framer Motion** (inspired design) featuring dynamic theming and interactive note-taking. This project recreates the tactile feel of a physical wall calendar with modern digital conveniences.

![Calendar Preview](https://img.shields.io/badge/Status-Complete-success?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-blue?style=for-the-badge&logo=tailwind-css)

---

## ✨ Key Features

- **High-Fidelity UI**: Meticulously designed Wire-O binding and hanger wire simulation that adapts to the theme.
- **Dynamic Theming**: Automatically extracts a color palette from the current month's image using `node-vibrant` to update UI accents, text, and background tints.
- **Interactive Notes**: Scoped note-taking for every date range. Notes are persistent using `localStorage` and tied specifically to the year and month.
- **Mobile Optimized**: A custom responsive hierarchy (**Image > Dates > Notes**) ensures a perfect experience on small screens while maintaining a side-by-side premium layout on desktop.
- **2026 Ready**: Accurate day-of-week calculations for all of 2026, including leap year handling (February 2026 has 28 days).
- **Persistent State**: Your notes and selected ranges are automatically saved and restored across sessions.

---

## 🛠️ Design Decisions

### 1. Tactile Simulation
The top of the calendar isn't just a static header. It uses a combination of SVG paths and CSS gradients to simulate:
- A curved copper hanger wire.
- Realistic double-loop "Wire-O" spiral binding.
- Shadow effects that create depth against the background.

### 2. Contextual Theming
Instead of a static theme, we use `node-vibrant` to pull colors directly from the scenery images. This creates a cohesive "vibe" for each month—cool blues for winter, warm oranges for autumn—without manual color coding.

### 3. Responsive State Management
On mobile, vertical space is at a premium. The layout was re-ordered to put the **Dates Grid** before the **Notes**, allowing users to immediately see their schedule. The height of the calendar is "locked" to a 6-row grid (42 slots) to prevent layout shifts when switching between months.

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: 18.x or later
- **npm**: 9.x or later

### Installation

1. **Clone the repository**:
   ```bash
   git clone <your-repo-url>
   cd takeuforward
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```

4. **Navigate to the app**:
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📂 Project Structure

- `/components/Calendar.tsx`: The heart of the application, containing theme extraction, date logic, and the UI assembly.
- `/app/globals.css`: Global styles and custom Tailwind utilities.
- `/public/`: Image assets used for the monthly scenery.

---

## 🎨 Styling with Tailwind
The project heavily utilizes Tailwind's functional classes combined with CSS variables for the dynamic theme:
- `--theme-primary`: Dominant vibrant color.
- `--theme-bg`: Tinted background for a low-contrast, premium feel.
- `--theme-accent`: Dark vibrant variant for better readability.

---
