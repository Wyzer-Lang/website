# SORM Safety Rules

> Order and simplification are the first steps toward the mastery of a subject.
> -- Thomas Mann

Rule M and Rule P decide where data lives. Once data is placed in regions, SORM enforces a small set of compile-time safety checks so references never point to freed memory, move out from under callers, or clash when mutated.

---

## Dangling References and Function Summaries

What happens if a function creates a local struct and returns `&c`?

```wyzer
struct Config { value: Int; }

fn make_ref() -> &Config {
    var c = Config.new(1);
    return &c;
}
```

Running `bud check` rejects it:

```text
file.wyz:5:5: error[ERR0202 (dangling-ref)]: function 'make_ref' returns a reference to local variable 'c'
```

Because `c` lives in `frame(make_ref)`, its region is freed the moment `make_ref` returns. Any `&Config` pointing to `c` would be left pointing at freed memory.

### Functions That Return One of Their Parameters

Suppose you write `pick_first(a: &Item, b: &Item) -> &Item` and pass `&x` (from the outer scope) and `&y` (from an inner `{ ... }` block). Does `s = pick_first(&x, &y)` become invalid after `y` goes out of scope?

```wyzer
struct Item { id: Int; }

fn pick_first(a: &Item, b: &Item) -> &Item { return a; }

fn main() {
    var x = Item.new(1);
    var s = &x;
    {
        var y = Item.new(2);
        s = pick_first(&x, &y);
    }
    use(s);
}
```

`bud check` accepts this with no lifetime annotations needed. Wyzer inspects `pick_first` and records which parameter its return value can come from. Here, the return value can only come from `a` (`x`), never `b` (`y`), so `s` only depends on `x`.
^note: Because the compiler tracks which parameter a function returns, you get lifetime safety across function calls without writing `'a` annotations.

Now what happens if we change the function to `pick_second` (returning `b` instead of `a`)?

```wyzer
fn pick_second(a: &Item, b: &Item) -> &Item { return b; }

fn main() {
    var x = Item.new(1);
    var s = &x;
    {
        var y = Item.new(2);
        s = pick_second(&x, &y);
    }
    use(s);
}
```

`bud check` **rejects** it:

```text
file.wyz:8:9: error[ERR0202 (dangling-ref)]: reference to 'y' escapes the scope where 'y' lives
```

The compiler sees that `pick_second` returns `b` (`y`), and `y` is destroyed at `}` before `use(s)` runs.

---

## `Vec<T>` vs `Stable<T>`

Why does Wyzer have both `Vec<T>` and `Stable<T>`?

A `Vec<T>` stores its elements side by side in one contiguous buffer. That is fast for caches and looping, but when you `push` to a full `Vec`, it may grow and move every element to a new address in memory.

What happens if you take a reference into a `Vec` and then `push` to it?

```wyzer
struct Item { id: Int; }
struct List { items: Vec<Item>; }

fn first(list: &List) -> &Item {
    return &list.items[0];
}

fn main() {
    var list = List.new();
    var f = first(&list);
    list.items.push(Item.new(2));
    use(f);
}
```

`bud check` rejects `use(f)`:

```text
file.wyz:12:9: error[ERR0203 (stale-ref)]: reference 'f' may be stale: its target was mutated after the reference was taken
```

Because pushing to `list.items` might move the buffer, `f` could end up pointing at old memory.

### When You Need Fixed Addresses: `Stable<T>`

If you are building a graph or tree where nodes hold `~Node` or `&Node` pointers to other nodes, you don't want `push` to move existing nodes around. That is what `Stable<T>` is for:

```wyzer
struct Node {
    id: Int;
    edges: Vec<~Node>;
}

struct Graph {
    nodes: Stable<Node>;
}

fn connect(a: Node!, b: ~Node) {
    a.edges.push(b);
}

fn main() {
    var g = Graph.new();
    g.nodes.push(Node.new(1));
    g.nodes.push(Node.new(2));
    connect(g.nodes[0], g.nodes[1]);
}
```

Notice two things here:
1. `Graph.nodes` is `Stable<Node>`, so pushing `Node.new(2)` never moves `Node.new(1)`.
2. `Node.edges` stays a fast `Vec<~Node>` because `edges` only stores handles. Growing `edges` moves the handles, not the `Node`s they point to.

What happens if you remove a node from `Stable<Node>` while another node's `edges` still points to it?

```wyzer
remove(g.nodes, 1);
use(g.nodes[0].edges);
```

`bud check` rejects it with `ERR0203 (stale-ref)`, because removing an item destroys it and invalidates references to it. Freed slots in `Stable<T>` are only reused if `T` is never pointed to by `&` or `~` anywhere in the program; otherwise old slots stay retired until the owning region ends.

---

## Moving a Borrowed Value

What happens if a tree node has children pointing back up at it (`parent: Option<&Node>`), and you try to `return root;` after adding a child?

```wyzer
struct Node {
    id: Int;
    parent: Option<&Node>;
    children: Stable<Node>;
}

fn add_child(parent: Node!, id: Int) {
    var child = Node.new(id, Some(parent));
    parent.children.push(child);
}

fn build() -> Node {
    var root = Node.new(10, None);
    add_child(root, 20);
    return root;
}
```

`bud check` rejects `return root;`:

```text
file.wyz:15:5: error[ERR0207 (move-while-borrowed)]: cannot move 'root' while it has live references
```

Even though `children` is `Stable<Node>`, `root` itself is a local variable on `build`'s stack frame. Returning `root` by value would move `root` to a new address, breaking `child.parent`. A value with live references must stay in place (or live inside a `Stable<T>`).

---

## Shared Writes and Aliasing

### No Writing Through `~`

Shared (`~T`) handles are read-only. What happens if `Logger` holds `config: ~Config` and tries to modify `l.config.name` through that shared handle?

```wyzer
struct Config { name: Str; }
struct Logger { config: ~Config; }

fn rename(l: Logger!) {
    l.config.name = "new";
}
```

`bud check` rejects it:

```text
file.wyz:5:19: error[ERR0204 (shared-write)]: cannot write through a shared (~) value
```

Because `config` is shared, mutating it through one holder's `~` handle would surprise every other holder sharing the same `Config`. Mutate through the owner or a unique `!` parameter instead.

### One Writer at a Time (`alias-conflict`)

What happens if you pass the same variable `x` to two `!` (mutable) parameters in `swap(x, x);`, or pass `v` as both mutable and `&v` in `append(v, &v);`?

```wyzer
fn swap(a: Int!, b: Int!) { }

fn main() {
    var x = Int.new(1);
    swap(x, x);
}
```

`bud check` rejects it:

```text
file.wyz:5:9: error[ERR0205 (alias-conflict)]: variable 'x' is passed to multiple mutable parameters in the same call
```

Mixing a mutable parameter and a `&` borrow in the same call fails for the same reason:

```wyzer
fn append(dst: Vec!, src: &Vec) { }

fn main() {
    var v = Vec.new();
    append(v, &v);
}
```

```text
file.wyz:5:11: error[ERR0205 (alias-conflict)]: variable 'v' is passed as both mutable and by reference in the same call
```

Every function is checked assuming its `!` parameters point to distinct values from each other and from any `&` borrows. Passing `x` twice, or mutating `v` while reading `&v`, breaks that assumption and would cause subtle bugs.

What about `swap(v[0], v[1])`? Wyzer allows distinct constant indices (`0` and `1` are provably different elements), while rejecting `swap(v[0], v[0])` and unknown runtime indices like `swap(v[i], v[j])`:

```wyzer
fn main() {
    var v = Vec.new();
    var i = 0;
    var j = 1;
    swap(v[0], v[1]);   // ok
    swap(v[0], v[0]);   // error[ERR0205 (alias-conflict)]
    swap(v[i], v[j]);   // error[ERR0205 (alias-conflict)]
}
```

---

## Cycles and `drop`

In Chapter 7 we saw that two-way cycles (`Option<~Node>`) are allowed. What happens if a `drop` destructor tries to read through a `~` field?

```wyzer
struct Node {
    value: Int;
    next: Option<~Node>;
}

fn drop(self: Node!) {
    use(self.next);
}
```

`bud check` rejects it:

```text
file.wyz:7:13: error[ERR0208 (shared-drop-read)]: destructor 'drop' cannot read through shared (~) field 'next'
```

When a region tears down a cycle (`A` and `B` pointing to each other), one node has to drop first. Whichever drops first leaves the other node holding a `~` to an already-cleaned-up object. Forbidding `drop` from reading `~` fields eliminates that entire class of destructor bugs without needing a fragile drop order.

### What Is Still Being Built?

Two areas from the SORM design are still under active development:

- **Allocating into a parameter's region**: When a helper like `push_back(tail: Node!, v: Int)` creates `var n = Node.new(v, None, Some(tail));` and links `tail.next = Some(n);`, `n` should live in `tail`'s region (`frame(main)`) rather than `push_back`'s frame.
- **Concurrency checks**: Allowing multiple threads to read shared data safely while rejecting concurrent unsynchronized writes (`ERR0301 (data-race)`).
