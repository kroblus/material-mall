# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

react18 + material-ui V5 + a little ant design

a simple online mall

### `npm start`

Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

## Frontend + backend development

The repository now contains both apps:

- frontend: repository root
- backend: `server/`

Useful commands:

- `npm run start:client` - start only the React app on port 3000
- `npm run start:server` - start only the Spring Boot app on port 8080
- `npm run dev` - open two PowerShell windows and start both apps together

During local development, frontend requests use relative paths such as `/api/products`.
Create React App proxies them to `http://localhost:8080`, so backend URLs no longer need to be hard-coded in components.
