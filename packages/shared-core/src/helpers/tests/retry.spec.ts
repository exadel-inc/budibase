import { retry } from "../retry"

describe("retry", () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it("calls fn immediately without waiting on the first attempt", async () => {
    const fn = jest.fn().mockResolvedValue("ok")

    await expect(retry(fn)).resolves.toBe("ok")
    expect(fn).toHaveBeenCalledTimes(1)
    expect(jest.getTimerCount()).toBe(0)
  })

  it("backs off between attempts and throws the last error", async () => {
    jest.spyOn(Math, "random").mockReturnValue(0.5)
    const fn = jest
      .fn()
      .mockRejectedValueOnce(new Error("first"))
      .mockRejectedValueOnce(new Error("second"))
      .mockRejectedValueOnce(new Error("third"))

    const result = retry(fn, { times: 3 }).catch(e => e)

    await jest.advanceTimersByTimeAsync(0)
    expect(fn).toHaveBeenCalledTimes(1)

    await jest.advanceTimersByTimeAsync(999)
    expect(fn).toHaveBeenCalledTimes(1)
    await jest.advanceTimersByTimeAsync(1)
    expect(fn).toHaveBeenCalledTimes(2)

    await jest.advanceTimersByTimeAsync(1500)
    expect(fn).toHaveBeenCalledTimes(3)

    expect(await result).toEqual(new Error("third"))
  })

  it("rejects an invalid retry count", async () => {
    await expect(retry(jest.fn(), { times: 0 })).rejects.toThrow(
      "invalid retry count: 0"
    )
  })
})
