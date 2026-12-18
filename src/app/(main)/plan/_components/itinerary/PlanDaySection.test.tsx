import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PlanDaySection } from "./PlanDaySection";

describe("PlanDaySection", () => {
  it("일차 제목 뒤에 날짜를 두고 접기 토글은 두지 않는다", () => {
    const html = renderToStaticMarkup(
      createElement(
        PlanDaySection,
        {
          title: "1일차",
          subtitle: "07. 16 목",
        },
        createElement("div", null, "일정"),
      ),
    );

    expect(html.indexOf("1일차")).toBeLessThan(html.indexOf("07. 16 목"));
    expect(html).not.toContain("aria-expanded");
  });

  it("일차 제목 줄에 경로 보기 스위치를 두지 않는다", () => {
    const html = renderToStaticMarkup(
      createElement(
        PlanDaySection,
        {
          title: "1일차",
          subtitle: "07. 16 목",
        },
        createElement("div", null, "장소 카드"),
      ),
    );

    expect(html).not.toContain('role="switch"');
    expect(html).not.toContain("경로 보기");
  });
});
