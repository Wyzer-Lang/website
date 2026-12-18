# Variables and Comments

> Clarity is the counterbalance of profound thoughts.
> -- Luc de Clapiers, Marquis de Vauvenargues

In Wyzer, you openly decide if a variable may be reassigned, and this decision will then be visible in your program. This has benefits for the readability of your program, but also enables the compiler to perform better optimizations.

---

## Variables and Mutability Of Variables

Wyzer uses `const` for immutable variables and `var` for mutable variables:
^note: Defaulting to `const` makes accidental mutations impossible without opting into `var`.

```wyzer
use std.io;

fn main() {
    const x = 5;
    io.println("The value of x is:", x);
    x = 6;
    io.println("The value of x is:", x);
}
```

If you run `bud check` or `bud run` on this program, the compiler rejects the reassignment with `ERR0206 (immutable-assign)`:

```text
file.wyz:6:5: error[ERR0206 (immutable-assign)]: cannot assign to immutable variable 'x'
```

It is important that you get compile-time errors when attempting to change a value that's designated as immutable, because this guarantees that a value you promised wouldn't change won't unexpectedly be modified elsewhere.

When you *do* want a variable to change, declare it with `var`:

```wyzer
use std.io;

fn main() {
    var x = 5;
    io.println("The value of x is:", x);
    x = 6;
    io.println("The value of x is:", x);
}
```

Running this prints:

```text
The value of x is: 5
The value of x is: 6
```

### Type Annotations

Wyzer infers a variable's type from its initializer, but you can always write an explicit type annotation after `:` before `=`:

```wyzer
var count: u32 = 10;
const pi: f64 = 3.14;
```

### Top-Level Variables

Both `var` and `const` can also be declared at the top level of a file, outside `fn main()`:

```wyzer
const MAX_POINTS: u32 = 100000;
var counter: Int = 0;

fn main() {
    counter = counter + 1;
}
```

---

## Compile-Time Variables (`comptime`)

Some values are known before your program ever runs, and computing them at runtime wastes cycles for no reason. To evaluate a variable at compile time instead, prefix `var` or `const` with `comptime`:

```wyzer
comptime var x = 9;       // mutable variable (compile time)
comptime const y = 98;    // immutable variable (compile time)
```

Separating `comptime` from `const` means `const` can be used freely for runtime values that simply shouldn't be reassigned after initialization, while `comptime` explicitly tells the compiler to resolve the value during compilation. Just like runtime `const`, reassigning a `comptime const` is rejected with `ERR0206 (immutable-assign)`.

---

## Shadowing

When transforming a value through a few steps, inventing "throwaway" names like `spaces_str` and `spaces_num` quickly clutters a function. Instead, Wyzer lets you declare a new variable with the same name as a previous one inside an inner block `{ ... }`, *shadowing* the outer variable while the inner block is active:

```wyzer
use std.io;

fn main() {
    const x = 5;
    {
        const x = x * 2;
        io.println("The value of x in the inner scope is:", x);
    }
    io.println("The value of x is:", x);
}
```

Because shadowing creates a fresh binding rather than mutating the original one, `const` stays intact, and when the inner scope ends at `}`, the inner `x` disappears and the outer `x` is still `5`.

---

## Comments

Comments let you leave notes in your source code that the compiler ignores. Wyzer supports three kinds of comments:

- **Line comments** start with `//` and run until the end of the line:

```wyzer
// hello, world
var lucky_number = 7; // I'm feeling lucky today
```

- **Documentation comments** start with `///`:

```wyzer
/// Represents a 2D point.
struct Point {
    x: Int;
    y: Int;
}
```

- **Block comments** start with `/*` and end with `*/`, and can span multiple lines:

```wyzer
/* This comment spans
   multiple lines */
```
