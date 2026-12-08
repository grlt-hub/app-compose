import { compose, createTask, shape } from "@app-compose/core"

const firstName = createTask({
  meta: { name: "first-name" },
  run: { fn: () => "John" },
})

const lastName = createTask({
  meta: { name: "last-name" },
  run: { fn: () => "Doe" },
})

const fullNameShape = shape(
  {
    first: firstName.result,
    last: lastName.result,
  },
  (v) => `${v.first} ${v.last}`,
)

// as an array
// shape(
//   [firstName.result, lastName.result],
//   ([first, last]) => `${first} ${last}`,
// )

const fullName = createTask({
  meta: { name: "full-name" },
  run: {
    context: { fullName: fullNameShape },
    fn: console.log,
  },
})

// oxfmt-ignore
compose()
  .step([firstName, lastName])
  .step(fullName)
  .run()
