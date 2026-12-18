# Regions, Rule M, and Rule P

> Nature does not hurry, yet everything is accomplished.
> -- Laozi

Most languages manage memory in one of three ways: you call `free` yourself, a garbage collector pauses your program to clean up, or reference counting tracks every pointer at runtime (`Rc` / `Arc`). Wyzer takes a different path with **SORM (Static Ownership Resolution Model)**: every value lives in a *region* owned by a struct or a function's stack frame, and when that owner is destroyed, its entire region is freed in one step at zero runtime cost.

When everything belongs to a single owner, sharing data between two separate parts of a program requires a way to express that relationship without adding lifetime parameters everywhere or falling back to runtime reference counting. SORM handles this with two rules: **Rule M (the Marker Rule)** and **Rule P (the Placement Rule)**.

---

## Regions and Ownership Trees

Think of your program's data as a simple tree of boxes. When an `App` struct holds a `Loader` and a `Renderer` directly as fields, `App` owns both of them and their memory regions. When `App` goes away, `Loader`, `Renderer`, and everything inside `App`'s region are freed together.

When one struct *contains* another like this, Wyzer can tell from the layout alone which one lives longer. That containment tree is the foundation for both Rule M and Rule P.

To describe these relationships, Wyzer gives you four clear forms when storing or passing data:

- **`T`**: owned data. When its struct or function ends, Wyzer frees it automatically.
- **`&T`**: a read-only borrow pointing to data owned elsewhere.
- **`~T`**: a shared reference to data used by two or more places that do not own each other.
- **`T!`**: a mutable parameter, allowing a function to modify the caller's value directly.
^note: You do not need to write lifetime parameters like `'a` anywhere. Containment and `~` give the compiler everything it needs.

---

## Rule M (The Marker Rule)

> **Rule M**: A reference must be marked as shared (`~`) only when ownership cannot be proved from which struct or block contains which.

Let's see this in action. Suppose `App` owns a `Loader` (which owns `SharedData`) and a `Renderer` (which also needs to read `SharedData`).

What happens if we write `&SharedData` in `Renderer` without `~`?

```wyzer
struct SharedData {
    bytes: Vec<Int>;
}

struct Loader {
    data: SharedData;
}

struct Renderer {
    data: &SharedData;
}

struct App {
    loader: Loader;
    renderer: Renderer;
}
```

If we run `bud check`, Wyzer rejects it:

```text
file.wyz:10:11: error[ERR0201 (needs-tilde)]: 'data' in struct 'Renderer' points at a SharedData owned by an unrelated struct; use ~
```

Why did Wyzer reject `&SharedData` here? Because look at who holds whom:
- `App` contains `Loader`, and `Loader` contains `SharedData`.
- `App` also contains `Renderer`.
- `Renderer` does **not** contain `Loader`, and `Loader` does **not** contain `Renderer`.

Because `Renderer` and `Loader` are siblings (neither owns the other), Wyzer cannot prove from containment alone that `Renderer` will not outlive `Loader`'s `SharedData`. Rule M asks you to mark that link with `~SharedData` so the compiler knows it is shared between siblings.

The same rule applies to two separate local variables in a function. What happens if two local `Node`s try to point at each other using `&Node`?

```wyzer
struct Node {
    other: &Node;
}

fn main() {
    var x = Node.new();
    var y = Node.new();
    x.other = y;
    y.other = x;
}
```

`bud check` rejects both assignments:

```text
file.wyz:8:13: error[ERR0201 (needs-tilde)]: assigning 'y' to field 'other' of 'x' using '&' but they are unrelated locals; use ~
file.wyz:9:13: error[ERR0201 (needs-tilde)]: assigning 'x' to field 'other' of 'y' using '&' but they are unrelated locals; use ~
```

Neither `x` nor `y` owns the other. Changing `other: &Node;` to `other: ~Node;` tells Rule M that they are shared peers, and `bud check` accepts it.

### When Don't You Need `~`?

Now contrast that with a tree where each child holds a pointer back up to its parent:

```wyzer
struct Node {
    id: Int;
    parent: Option<&Node>;
    children: Stable<Node>;
}
```

What happens when we run `bud check` on this? It passes with **no `~` needed**. Why? Because `Node` contains `children: Stable<Node>`. Every child is owned by its parent, so containment proves the parent outlives its children. In a language with explicit lifetime parameters, a struct holding a reference like `parent` has to thread `'a` through the struct and every function that touches it; here, containment proves it automatically, and Rule M only asks for `~` when containment *cannot* prove ownership.

---

## Rule P (The Placement Rule)

Once you mark a shared field with `~`, where does the actual `SharedData` live in memory?

> **Rule P**: A shared value is placed in the region of the nearest owner that encloses all of its users and outlives every one of them.

Let's fix the `App` example by changing both fields to `~SharedData`. Think of this like the "fridge" pattern: both siblings point to the shared fridge, so Wyzer puts the fridge in the kitchen (`App`) that owns both of them:

```wyzer
struct SharedData {
    bytes: Vec<Int>;
}

struct Loader {
    data: ~SharedData;
}

struct Renderer {
    data: ~SharedData;
}

struct App {
    loader: Loader;
    renderer: Renderer;
}
```

Running `bud check` prints:

```text
place  data -> App
```

Here is what happened:
- Both `Loader` and `Renderer` use `~SharedData`.
- The nearest struct enclosing both `Loader` and `Renderer` is `App`.
- By **Rule P**, `SharedData` is placed in `App`'s region. When `App` is destroyed, `SharedData` is freed in the same step as `Loader` and `Renderer`.

Instead of wrapping `SharedData` in `Rc` or `Arc` (which increments and decrements a counter at runtime) or checking a generation number on every pointer read, Rule P resolves the owner at compile time so reading `~SharedData` is a direct pointer read.

### What If There Is No Common Enclosing Struct?

What happens if `Validator` and `Logger` both use `~Config`, and you create them as local variables inside `main`, with `validator` inside an inner `{ ... }` block?

```wyzer
struct Config { limit: Int; }
struct Validator { config: ~Config; }
struct Logger { config: ~Config; }

fn main() {
    var config = Config.new(42);
    {
        var validator = Validator.new(config);
        use(validator);
    }
    var logger = Logger.new(config);
}
```

If we run `bud check`, it prints:

```text
place  config -> frame(main)
place  validator -> block(main:8)
place  logger -> frame(main)
```

Notice why `config` wasn't placed in `block(main:8)`: `logger` uses `config` *after* that inner block ends. The nearest owner that encloses both `validator` and `logger` and outlives both of them is `frame(main)`, so Rule P places `config` in `frame(main)`.

---

## Cycles and Self-Referential Structs

Two-way links and structs that point into themselves are straightforward in Wyzer because regions are freed as a whole rather than one object at a time.

What happens if two local `Node`s point at each other through `Option<~Node>`?

```wyzer
struct Node {
    value: Int;
    next: Option<~Node>;
    prev: Option<~Node>;
}

fn main() {
    var a = Node.new(1, None, None);
    var b = Node.new(2, None, None);
    a.next = Some(b);
    b.prev = Some(a);
}
```

`bud check` accepts this directly:

```text
place  a -> frame(main)
place  b -> frame(main)
```

Both `a` and `b` live in `frame(main)`, and when `main` returns, `frame(main)` is cleaned up in one step. In reference-counted designs, two-way links require `Rc<RefCell<...>>` paired with `Weak` pointers so the cycle can ever be freed; with region teardown, `a` and `b` are freed together without reference counting and without a cycle leak.

Similarly, what if a struct points into another field of itself (`Cursor` holding `buffer: ~Buffer` and `pos: ~Buffer`)?

```wyzer
struct Cursor {
    buffer: ~Buffer;
    pos: ~Buffer;
}

struct Buffer { size: Int; }
```

`bud check` outputs:

```text
place  buffer -> Cursor
place  pos -> Cursor
```

Because `~Buffer` refers to an item stored in `Cursor`'s region rather than a raw offset inside `Cursor`'s own struct bytes, moving `Cursor` by value copies the handles without breaking their addresses, avoiding the `Pin` or `unsafe` machinery that self-referential structs normally require.

Understanding where data is placed is the first half of SORM. When objects live inside dynamic containers or when references are passed across functions and blocks, you also need to know what keeps those references valid until their region is freed, which we cover in the next chapter.
