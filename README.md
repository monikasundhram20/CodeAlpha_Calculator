# CodeAlpha — Calculator (Task 2)

A modern, responsive calculator built using **HTML, CSS, and JavaScript** for the **CodeAlpha Frontend Development Internship — Task 2: Build a Calculator**.

## Features

- **Arithmetic operations**: Addition (`+`), Subtraction (`−`), Multiplication (`×`), Division (`÷`), Percentage (`%`), and sign toggle (`±`)
- **Real-time result preview** as you type an expression
- **Safe expression evaluator** (no `eval()`) with proper operator precedence and division-by-zero handling
- **Full keyboard support** with visual key press feedback
- **Calculation history** saved in `localStorage` (toggleable panel; click any past result to reuse it)
- **Dark / Light theme toggle** saved in `localStorage`
- **Responsive design** that works cleanly on desktop and mobile screens

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `0`–`9`, `.` | Enter digits / decimal |
| `+`, `-`, `*`, `/` | Arithmetic operators |
| `%` | Convert last number to percentage |
| `Enter` or `=` | Calculate result |
| `Backspace` | Delete last character |
| `Escape` or `C` | Clear display (AC) |
| `H` | Toggle calculation history |

## Project Structure

```
CodeAlpha_Calculator/
├── index.html   # Calculator markup
├── style.css    # Responsive styles & dark/light themes
├── script.js    # Safe parser, live preview, keyboard & history logic
└── README.md    # Documentation
```

## How to Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/monikasundhram20/CodeAlpha_Calculator.git
   ```
2. Open `index.html` in any web browser.

---

Built for **CodeAlpha Frontend Development Internship**.
