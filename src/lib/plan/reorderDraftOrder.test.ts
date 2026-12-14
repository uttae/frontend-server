import { describe, expect, it } from "vitest";

import { mergeDraftOrder } from "./reorderDraftOrder";

describe("mergeDraftOrder", () => {
  it("서버 목록이 그대로면 초안 순서", () => {
    expect(mergeDraftOrder([3, 1, 2], [1, 2, 3])).toEqual([3, 1, 2]);
  });

  it("서버에서 지운 장소는 뺀다", () => {
    expect(mergeDraftOrder([3, 1, 2], [1, 3])).toEqual([3, 1]);
    expect(mergeDraftOrder([3, 1, 2], [])).toEqual([]);
  });

  it("새로 추가된 장소는 서버 순서에서 바로 앞 장소 뒤에 넣는다", () => {
    expect(mergeDraftOrder([3, 1, 2], [1, 9, 2, 3])).toEqual([3, 1, 9, 2]);
    expect(mergeDraftOrder([3, 1, 2], [1, 2, 3, 9])).toEqual([3, 9, 1, 2]);
  });

  it("바로 앞이 없으면 맨 앞에 넣는다", () => {
    expect(mergeDraftOrder([3, 1, 2], [9, 1, 2, 3])).toEqual([9, 3, 1, 2]);
  });

  it("바로 앞도 새 장소면 이어서 넣는다", () => {
    expect(mergeDraftOrder([2, 1], [1, 8, 9, 2])).toEqual([2, 1, 8, 9]);
    expect(mergeDraftOrder([2, 1], [8, 9, 1, 2])).toEqual([8, 9, 2, 1]);
  });

  it("삭제와 추가가 함께 와도 같은 규칙", () => {
    expect(mergeDraftOrder([3, 1, 2], [2, 9, 3])).toEqual([3, 2, 9]);
  });

  it("다른 사람이 바꾼 순서보다 초안 순서가 이긴다", () => {
    expect(mergeDraftOrder([3, 1, 2], [2, 1, 3])).toEqual([3, 1, 2]);
  });
});
