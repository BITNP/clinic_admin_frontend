// A model policy is an ordered preference list; the first model is preferred.
export const moveModel = (ids: number[], id: number, offset: number): number[] => {
  const index = ids.indexOf(id)
  const next = index + offset
  if (index < 0 || next < 0 || next >= ids.length) return ids.slice()
  const copy = ids.slice()
  ;[copy[index], copy[next]] = [copy[next], copy[index]]
  return copy
}

export const addModel = (ids: number[], id: number): number[] =>
  ids.includes(id) ? ids.slice() : [...ids, id]

export const removeModel = (ids: number[], id: number): number[] =>
  ids.filter((value) => value !== id)
