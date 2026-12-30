const rank = (key: string, order: readonly string[]) => {
  const index = order.indexOf(key)
  return index === -1 ? order.length : index
}

const isOrdered = (keys: readonly string[], order: readonly string[]) => {
  let previous = -1

  for (const key of keys) {
    const next = rank(key, order)
    if (next < previous) return false
    previous = next
  }

  return true
}

export { isOrdered, rank }
