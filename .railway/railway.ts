import { defineRailway, project, service } from "railway/iac";

export const partial = "linha-do-tempo";

export default defineRailway(() => project("open-education", {
  variables: { managed: false },
  resources: [
    service("linha-do-tempo", {
      build: { buildEnvironment: "V3", builder: "RAILPACK" },
      start: "npm start",
      healthcheck: "/healthz",
      healthcheckTimeout: 30,
      replicas: { "us-west2": 1 },
    }),
  ],
}));
