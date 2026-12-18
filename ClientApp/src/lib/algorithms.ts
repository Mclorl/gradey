/** Sorts into a new list with merge sort, in O(n log n). Items that compare as equal keep their order. */
export function mergeSort<T>(items: T[], compare: (a: T, b: T) => number): T[] {
  if (items.length < 2) return [...items]

  const middle = Math.floor(items.length / 2)
  const left = mergeSort(items.slice(0, middle), compare)
  const right = mergeSort(items.slice(middle), compare)

  const merged: T[] = []
  let l = 0
  let r = 0
  while (l < left.length && r < right.length) {
    merged.push(compare(left[l], right[r]) <= 0 ? left[l++] : right[r++])
  }
  return [...merged, ...left.slice(l), ...right.slice(r)]
}

/**
 * Finds the first item that passes, with binary search in O(log n). The list has to be sorted so that
 * every item after the first passing one passes too.
 */
export function binarySearch<T>(items: T[], passes: (item: T) => boolean): T | undefined {
  let low = 0
  let high = items.length
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (passes(items[middle])) high = middle
    else low = middle + 1
  }
  return items[low]
}
