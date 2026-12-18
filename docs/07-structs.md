# Structs

> Shape your data clearly, and the code that uses it will follow.
> -- Rob Pike

A *struct* lets you group related values together under one name and give each piece its own field name and type.

---

## Defining and Creating a Struct

Use the `struct` keyword followed by the struct's name and its fields inside `{ ... }` where each field must end with a semicolon `;`:

```wyzer
use std.io;

struct Point {
    x: Int;
    y: Int;
}

fn main() {
    var p = Point.new(3, 4);
    io.println("x:", p.x, "y:", p.y);
}
```

Running `bud run` prints:

```text
x: 3 y: 4
```

You construct an instance using `StructName.new(...)`, passing field values in the order they are declared and fields are accessed with dot notation (`p.x`, `p.y`).

^note: Keeping field order explicit in `StructName.new(...)` makes construction concise without extra boilerplate.

---

## Mutating Struct Fields

Now what happens if you try to change a field on a `var` struct versus a `const` struct?

With `var`, the struct binding is mutable, so you can update its fields:

```wyzer
use std.io;

struct Point {
    x: Int;
    y: Int;
}

fn main() {
    var p = Point.new(3, 4);
    p.x = 10;
    io.println("moved to:", p.x, p.y);
}
```

Output:

```text
moved to: 10 4
```

What if `p` was declared with `const` instead of `var`?

```wyzer
fn main() {
    const p = Point.new(3, 4);
    p.x = 10;
}
```

`bud check` rejects it before the program ever runs:

```text
file.wyz:9:5: error[ERR0206 (immutable-assign)]: cannot assign to immutable variable 'p'
```

Because `p` is `const`, neither `p` nor its fields can be reassigned.

---

## Passing Structs to Functions

When a function takes a struct, the parameter's modifier tells Wyzer (and the reader) how that function uses it:

- `p: Point`: owned by value
- `p: &Point`: borrowed read-only reference
- `p: Point!`: mutable parameter (the function can modify `p`)

Here is a function that reads a `Point` by reference and returns a new `Point`:

```wyzer
use std.io;

struct Point {
    x: Int;
    y: Int;
}

fn translate(p: &Point, dx: Int, dy: Int) -> Point {
    return Point.new(p.x + dx, p.y + dy);
}

fn main() {
    var origin = Point.new(1, 2);
    var moved = translate(&origin, 5, 10);
    io.println("origin:", origin.x, origin.y);
    io.println("moved:", moved.x, moved.y);
}
```

Output:

```text
origin: 1 2
moved: 6 12
```

---

## Why Can't a Struct Contain Itself Directly?

What happens if you try to define a linked list node by putting `Node` directly inside `Node`?

```wyzer
struct Node {
    value: Int;
    next: Node;
}
```

If you run `bud check` on this, Wyzer rejects it:

```text
file.wyz:1:1: error[ERR0103 (infinite-size)]: struct 'Node' contains itself by value
```

Why? Because if `Node` contained a full `Node` by value, each `Node` would need space for another `Node`, which would need space for another `Node`, requiring infinite memory.

To break the cycle, store child or neighbour nodes behind a collection (`Vec<Node>` or `Stable<Node>`) or a reference (`Option<&Node>` or `Option<~Node>`). How Wyzer checks those references is the subject of the next two chapters on SORM.
