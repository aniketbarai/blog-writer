# blog-writer

A clean, focused project for writing and publishing blog posts. This repository is the starting point for the **blog-writer** application.

## Overview

blog-writer is designed to make writing, organizing and publishing blog content simple. It provides a structured place for drafts, posts and publishing workflow, so you can focus on the content rather than the plumbing.

## Features

- **Write & edit** — create and manage blog posts in a distraction-free editor.
- **Organize** — categorize and tag posts for easy discovery.
- **Publish** — move drafts from `draft` to `published` with a single step.
- **Collaborate** — invite contributors to review and co-author content.

## Tech Stack

| Layer      | Technology                          |
| ---------- | ----------------------------------- |
| Frontend   | React                               |
| Backend    | Node.js + Express                   |
| Database   | MongoDB                             |
| Auth       | JSON Web Tokens (JWT)               |

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or newer)
- [npm](https://www.npmjs.com/) or [Yarn](https://yarnpkg.com/)
- [MongoDB](https://www.mongodb.com/) running locally or a connection string

## Installation

```bash
# 1. Clone the repository
git clone https://github.com/aniketbarai/blog-writer.git
cd blog-writer

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# then edit .env with your settings

# 4. Start the development server
npm run dev
```

The app should now be running at [http://localhost:5173](http://localhost:5173).

## Usage

```bash
# Run in development mode (hot reload)
npm run dev

# Build for production
npm run build

# Start the production server
npm start
```

## Environment Variables

| Variable       | Description                          | Example                |
| -------------- | ------------------------------------ | ---------------------- |
| `PORT`         | Port the server listens on           | `5000`                 |
| `MONGO_URI`    | MongoDB connection string            | `mongodb://localhost:27017/blog-writer` |
| `JWT_SECRET`   | Secret used to sign auth tokens      | `change-me`            |

## Contributing

Contributions are welcome! To get started:

1. Fork the repository.
2. Create a new branch: `git checkout -b feat/your-feature`.
3. Commit your changes with clear messages.
4. Open a pull request against `main`.

Please keep changes focused and add tests where applicable.

## License

This project is licensed under the [MIT License](LICENSE).
