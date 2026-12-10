import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";
import Projects from "./features/portfolio/Projects";

it("opens the tracker as a full document from project search", () => {
  render(<MemoryRouter><Projects /></MemoryRouter>);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Goal Tracker" } });
  const link = screen.getByRole("link", { name: /Goal Tracker/ });
  expect(link).toHaveAttribute("href", "/goal-tracker/");
  expect(link).not.toHaveAttribute("target");
  let nativeNavigation;
  const check = (event) => {
    nativeNavigation = !event.defaultPrevented;
    event.preventDefault();
  };
  window.addEventListener("click", check, { once: true });
  fireEvent.click(link);
  expect(nativeNavigation).toBe(true);
});
