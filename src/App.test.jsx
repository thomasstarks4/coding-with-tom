import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect } from "vitest";
import App from "./app/App";
import {
  getFeaturedProjects,
  getListedProjects,
  getVisibleProjects,
  TIER,
  projects,
} from "./config/project-registry";

const studioUrl = "https://billsweezygames.com/";
const games = ["tiny-jump", "everforge", "inkfold"];
const retainedApps = [
  ["Tom's Learning Hub", "/sentence-starters"],
  ["SimplyMathHW", "/math"],
  ["Truly Private Chat", "/tpc/home"],
];

function renderPage(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

function expectStudioAndApps() {
  expect(screen.getAllByRole("link").map((link) => link.href)).toContain(studioUrl);
  for (const [name, path] of retainedApps) {
    const link = screen.getByRole("link", { name: new RegExp(name, "i") });
    expect(link).toHaveAttribute("href", path);
  }
}

function expectStudioGameLinks() {
  const links = screen.getAllByRole("link").map((link) => link.href);
  for (const slug of games) {
    expect(links).toContain(`${studioUrl}games/${slug}`);
  }
}

describe("App", () => {
  it("renders the home page hero and the current featured work", () => {
    renderPage("/");
    expect(
      screen.getByRole("heading", { name: /Thomas Starks/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Full-Stack Software Engineer/i)).toBeInTheDocument();
    expectStudioAndApps();
  });

  it("showcases the studio's games and the three retained apps", () => {
    renderPage("/projects");
    expectStudioAndApps();
    expectStudioGameLinks();
    for (const title of [
      "JavaScript IDE",
      "Spirit Quest",
      "Forest Platformer",
      "MyRepBro",
      "Plant Label Studio",
      "Progress Tracker",
      "Meal Tracking Guru",
      "SimplyDo",
    ]) {
      const retired = screen.queryByRole("link", { name: new RegExp(title, "i") });
      expect(retired).not.toBeInTheDocument();
    }
  });

  it("filters the public selection to studio games", async () => {
    const user = userEvent.setup();
    renderPage("/projects");
    await user.click(screen.getByRole("button", { name: /^Games$/i }));
    expectStudioGameLinks();
    expect(screen.queryByRole("link", { name: /SimplyMathHW/i })).not.toBeInTheDocument();
  });

  it("finds games by title and keeps retired projects out of search", async () => {
    const user = userEvent.setup();
    renderPage("/projects");
    const search = screen.getByRole("searchbox");
    await user.type(search, "Everforge");
    const results = screen.getAllByRole("link").map((link) => link.href);
    expect(results).toContain(`${studioUrl}games/everforge`);
    expect(results).not.toContain(`${studioUrl}games/tiny-jump`);
    await user.clear(search);
    await user.type(search, "Spirit Quest");
    expect(screen.queryByRole("link", { name: /Spirit Quest/i })).not.toBeInTheDocument();
    expect(screen.getByText(/no matches/i)).toBeInTheDocument();
  });

  it("redirects /apps to /projects", () => {
    renderPage("/apps");
    expect(screen.getByRole("heading", { name: /^Projects$/i })).toBeInTheDocument();
  });
});

describe("project-registry", () => {
  it("only exposes featured and listed projects publicly", () => {
    const visible = getVisibleProjects();
    expect(visible.every((p) => p.tier !== TIER.HIDDEN)).toBe(true);
    expect(visible.length).toBe(
      getFeaturedProjects().length + getListedProjects().length,
    );
  });

  it("keeps store hidden", () => {
    const store = projects.find((p) => p.id === "store");
    expect(store).toBeUndefined();
  });
});
