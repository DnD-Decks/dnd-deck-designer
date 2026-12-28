import { render } from "@testing-library/react";
import { memoryLocation } from "wouter/memory-location";
import { App } from "./app.component.tsx";

export const renderAt = (path: string) => {
  const memory = memoryLocation({ path, record: true });
  render(<App hook={memory.hook} />);
  return memory;
};
