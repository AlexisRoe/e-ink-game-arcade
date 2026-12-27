import type { ReactNode } from "react";

/** Props of {@link ToolSwitch}. */
interface ToolSwitchProps<Tool> {
  /** Accessible name. */
  label: string;
  /** The tools in display order. */
  tools: readonly { value: Tool; label: ReactNode }[];
  /** Chosen tool. */
  value: Tool;
  /** Called with the newly chosen tool. */
  onChange: (tool: Tool) => void;
}

/** Large buttons that decide what a tap on the board does; the chosen one is inverted. */
export function ToolSwitch<Tool extends string>({
  label,
  tools,
  value,
  onChange,
}: ToolSwitchProps<Tool>) {
  return (
    <fieldset className="tools" aria-label={label}>
      {tools.map((tool) => (
        <button
          key={tool.value}
          type="button"
          aria-pressed={tool.value === value}
          onClick={() => onChange(tool.value)}
        >
          {tool.label}
        </button>
      ))}
    </fieldset>
  );
}
