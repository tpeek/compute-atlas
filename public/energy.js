const storageKey = 'atlas.energy.v1'
const defaults = { price: 0.15, groups: [{ count: 1, watts: 100, hours: 8 }] }

export function estimate(plan) {
  if (
    !Number.isFinite(plan?.price) ||
    plan.price < 0 ||
    !Array.isArray(plan.groups) ||
    !plan.groups.length
  )
    return null
  let daily = 0
  for (const group of plan.groups) {
    if (
      !group ||
      !Number.isSafeInteger(group.count) ||
      group.count < 1 ||
      !Number.isFinite(group.watts) ||
      group.watts < 0 ||
      !Number.isFinite(group.hours) ||
      group.hours < 0 ||
      group.hours > 24
    )
      return null
    daily += (group.count * group.watts * group.hours) / 1000
  }
  const energy = daily * 30,
    month = energy * plan.price,
    year = daily * 365 * plan.price
  return [energy, month, year].every(Number.isFinite) ? { energy, month, year } : null
}

export function powerPlanner(root) {
  const groups = root.querySelector('.machines')
  const price = root.querySelector('#price')
  const message = root.querySelector('[role=status]')
  const output = root.querySelector('output')
  const save = root.querySelector('#save-power')
  const forget = root.querySelector('#forget-power')
  const read = () => ({
    price: price.valueAsNumber,
    groups: [...groups.children].map((row) => {
      const [count, watts, hours] = Array.from(
        row.querySelectorAll('input'),
        (input) => input.valueAsNumber,
      )
      return { count, watts, hours }
    }),
  })
  function update() {
    const value = estimate(read())
    save.disabled = !value
    message.textContent = ''
    output.textContent = value
      ? value.energy.toFixed(2) +
        ' kWh over 30 days · cost ' +
        value.month.toFixed(2) +
        ' over 30 days or ' +
        value.year.toFixed(2) +
        ' over 365 days in your currency'
      : 'Use whole computer counts of at least one, nonnegative watts and price, and 0 to 24 hours per day.'
  }
  function numberRows() {
    Array.from(groups.children).forEach((row, i) => {
      row.querySelector('legend').textContent = 'Computer group ' + (i + 1)
      const remove = row.querySelector('button')
      remove.disabled = groups.children.length === 1
      remove.setAttribute('aria-label', 'Remove group ' + (i + 1))
    })
  }
  function add(group) {
    const row = document.createElement('fieldset')
    row.innerHTML =
      '<legend></legend><div class="filters"><label>Computers<input type="number" min="1" step="1"></label><label>Watts<input type="number" min="0" step="any"></label><label>Hours / day<input type="number" min="0" max="24" step="any"></label><button type="button">Remove</button></div>'
    const inputs = row.querySelectorAll('input')
    inputs[0].value = group.count
    inputs[1].value = group.watts
    inputs[2].value = group.hours
    row.querySelector('button').onclick = () => {
      const adjacent = row.previousElementSibling || row.nextElementSibling
      row.remove()
      numberRows()
      update()
      adjacent.querySelector('input').focus()
    }
    groups.append(row)
    return inputs[0]
  }
  function load(plan) {
    price.value = plan.price
    groups.replaceChildren()
    plan.groups.forEach(add)
    numberRows()
    update()
  }
  root.querySelector('#add-power').onclick = () => {
    const input = add({ count: 1, watts: '', hours: 8 })
    numberRows()
    update()
    input.focus()
  }
  root.oninput = update
  save.onclick = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(read()))
      message.textContent = 'Saved in this browser. Save again after editing.'
      forget.disabled = false
    } catch {
      message.textContent = 'Unable to save in this browser.'
    }
  }
  forget.onclick = () => {
    try {
      localStorage.removeItem(storageKey)
      forget.disabled = true
      message.textContent = 'Saved plan removed. The numbers on screen are still editable.'
      save.focus()
    } catch {
      message.textContent = 'Unable to remove the saved plan.'
    }
  }
  let plan
  try {
    plan = JSON.parse(localStorage.getItem(storageKey))
  } catch {
    plan = null
  }
  const valid = Boolean(estimate(plan))
  load(valid ? plan : defaults)
  forget.disabled = !valid
  message.textContent = valid
    ? 'Loaded your saved plan.'
    : 'Example values. Enter your own measurements.'
}
