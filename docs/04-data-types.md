# Data Types & Operators

> Simplicity is about subtracting the obvious and adding the meaningful.
> -- John Maeda, The Laws of Simplicity

Each value in Wyzer is of some *data type*, allowing the compiler to understand what operations can apply to it. As a *statically typed* language, these are determined prior to execution of your program.
In many cases, the type may be deduced by Wyzer from an assignment. However, should you wish to be explicit, or if there is ambiguity, types may be appended following a colon:

```wyzer
const guess: u32 = 42;
```

We'll look at two data type subsets: *scalar* and *compound* (container) types, followed by the operators that work on them.

---

## Scalar Types

A *scalar* type represents a single value. Wyzer has five primary scalar types: integers, floating-point numbers, booleans, characters, and strings.

### Integer Types

An *integer* is a number without a fractional component. You can use the general `Int` type or choose a specific bit width and signedness:

| Length | Signed | Unsigned |
| --- | --- | --- |
| Default | `Int` | - |
| 8-bit | `i8` | `u8` |
| 16-bit | `i16` | `u16` |
| 32-bit | `i32` | `u32` |
| 64-bit | `i64` | `u64` |
| Architecture | `isize` | `usize` |

Each variant can be either signed or unsigned and has an explicit size:
- **Signed** variants (`i8` through `i64`, `isize`, `Int`) can store negative numbers as well as positive ones.
- **Unsigned** variants (`u8` through `u64`, `usize`) store only non-negative numbers.
- **`isize` and `usize`** depend on the architecture of the computer your program is running on (64-bit on 64-bit systems, 32-bit on 32-bit systems).

If you don't specify a type on an integer literal like `42`, it defaults to `Int` (64-bit signed). The presence of the default `Int` type combined with these explicitly sized types allows idiomatic, non-ceremonious usage in much code, but also the ability to precisely control integer sizes for e.g. protocol and device interaction.

### Floating-Point Types

Similarly, Wyzer contains support for *floating-point* numbers, i.e. those containing a decimal point; `Float`, `f32` and `f64`. In a similar vein, the default type `Float` is provided (of 64-bit floating point) but if smaller/less precise floating point representations are appropriate to, for example, reduce the memory bandwidth required, then `f32` can be employed.

```wyzer
fn main() {
    const x = 2.0;        // Float / f64
    const y: f32 = 3.5;   // f32
}
```

### The Boolean Type

As in most other programming languages, a boolean type in Wyzer has two possible values: `true` and `false`. The boolean type is specified using `Bool`:

```wyzer
fn main() {
    const t = true;
    const f: Bool = false;   // with explicit type annotation
}
```

Keeping `Bool` distinct from integers prevents accidental truthiness bugs, so conditions in control flow and logical expressions are always explicit.

### The Character Type

Wyzer's `Char` type represents a single character literal, written with single quotes (as opposed to string literals, which use double quotes):

```wyzer
fn main() {
    const c = 'z';
    const letter: Char = 'W';
    const newline: Char = '\n';
}
```

### The String Type

A `Str` holds text written inside double quotes:

```wyzer
const greeting: Str = "hello\nworld";
```

Escape sequences supported inside `Str` literals include `\n`, `\t`, `\r`, `\\`, and `\"`.

---

## Compound & Container Types

*Compound* types group multiple values into one type.

### Lists: `Vec<T>` and `Stable<T>`

In many languages there is just one type of dynamic array and you are on your own with invalidating pointers. In Wyzer lists are split into two types, depending on whether elements are allowed to be moved in memory:


- **`Vec<T>`** allocates elements contiguously in a single buffer, which makes sequential iteration fast and cache-friendly. The trade-off is that growing or removing items may reallocate and move elements in memory which invalidates any `&` or `~` references pointing into it.
- **`Stable<T>`** allocates elements in non-relocating chunks so every item stays at a fixed memory address across `push` and `insert`. You reach for `Stable<T>` when building trees, graphs, or caches where elements hold references to each other and cannot safely move.

^note: Separating `Vec<T>` and `Stable<T>` makes address stability a property the compiler can verify instead of an assumption you have to remember.

```wyzer
var nums = Vec.new();
nums.push(10);
nums.push(20);
var first = nums[0];   // 10
```

### `Option<T>`

Wyzer does not allow null pointers. Instead there is an `Option<T>` type that can take two values `Some(v)` and `None`. The latter is used if a value of type `T` is absent. You are therefore forced, via the type system, to deal with the possibility of a value being `None` and avoid crashes.


> [!NOTE]
> `Map`, `Set`, and `Result` are also recognized as type names by the type checker, though runtime constructors and methods for them are not implemented yet.

---

## Operators

### Numeric Operations

The arithmetic operators `+`, `-`, `*`, `/`, `%` and unary `-` operate on numeric values. `+` can additionally be used to concatenate `Str` values.


```wyzer
use std.io;

fn main() {
    // addition
    const sum = 5 + 10;

    // subtraction
    const difference = 95.5 - 4.3;

    // multiplication
    const product = 4 * 30;

    // division
    const quotient = 56.7 / 32.2;
    const truncated = -5 / 3;   // results in -1

    // remainder
    const remainder = 43 % 5;

    // string concatenation
    const name = "wy" + "zer";

    io.println(sum, difference, product, quotient, truncated, remainder, name);
}
```

### Comparison Operations

Values can be compared with `==`, `!=`, `<`, `<=`, `>`, and `>=`, producing a `Bool`:

```wyzer
const same: Bool = 5 == 5;        // true
const diff: Bool = 5 != 3;        // true
const less: Bool = 2 < 10;        // true
const at_most: Bool = 10 <= 10;   // true
```

### Logical Operations

Boolean logic uses `&&` (AND), `||` (OR), and `!` (NOT). Both `&&` and `||` short-circuit, so the right-hand side is only evaluated if the left-hand side does not already determine the result. This avoids unnecessary computation and lets you safely guard expressions like checking a condition before using a value:

```wyzer
const ready: Bool = true;
const paused: Bool = false;

const run: Bool = ready && !paused;       // true
const fallback: Bool = paused || ready;   // true
```

### Operator Precedence

From lowest to highest:

1. Assignment: `=`
2. Logical OR: `||`
3. Logical AND: `&&`
4. Equality: `==`, `!=`
5. Comparison: `<`, `<=`, `>`, `>=`
6. Addition / Subtraction: `+`, `-`
7. Multiplication / Division / Modulo: `*`, `/`, `%`
8. Unary: `&`, `-`, `!`
9. Postfix: `.field`, `call(...)`, `[index]`
