# BD Labs Website

The official website for BD Labs, an independent software
development studio by Ben Donaldson.

The website introduces BD Labs, showcases software projects
and experiments, and provides a way to get in touch.

## Technology Stack

- Next.js — React framework with App Router
- React — User interface
- TypeScript — Static type checking
- Tailwind CSS — Styling
- ESLint — Code quality
- Prettier — Code formatting
- pnpm — Package management
- Vercel — Planned hosting platform

## Getting Started

### Prerequisites

- Node.js 24.x
- pnpm 12.31.0

### Installation

Clone the repository.

```bash
git clone https://github.com/bdlabs-dev/bd-labs-site.git
cd bd-labs-site
```

Install dependencies.

```bash
pnpm install
```

Start the development server.

```bash
pnpm dev
```

Open [localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

| Command             | Description                  |
| ------------------- | ---------------------------- |
| `pnpm dev`          | Start the development server |
| `pnpm build`        | Create a production build    |
| `pnpm start`        | Start the production server  |
| `pnpm lint`         | Run ESLint                   |
| `pnpm lint:fix`     | Fix supported lint issues    |
| `pnpm format`       | Format project files         |
| `pnpm format:check` | Check formatting             |
| `pnpm typecheck`    | Check TypeScript types       |
| `pnpm check`        | Run all code quality checks  |

## Development Workflow

1. Create or select an issue in Linear.
2. Create a branch using the Linear issue identifier.
3. Implement and validate the changes.
4. Open a pull request linked to the Linear issue.
5. Review and merge into `main`.

Run the following commands before opening a pull request.

```bash
pnpm check
pnpm build
```

## License

Copyright © 2026 Ben Donaldson. All rights reserved.
