# Getting Started & Toolchain
> Compiler should be called Bud. Made an error? Hold your beer, Bud's got your back: the Bud Wyzer compiler!
> -- kazinator, Hacker News


Wyzer splits its toolchain into two binaries:

- **`wyzer`**: the compiler and checker.
- **`bud`**: the package manager and front-end CLI (similar to `cargo` for Rust).

## Hello World

Create a file named `hello.wyz`:

```wyz
use std.io;

fn main() {
    io.println("hello world");
}
```

Run it with `bud`:

```sh
bud run hello.wyz
```

## Common Commands

```sh
bud run <file.wyz>      # check and run a Wyzer program
bud check <file.wyz>    # run the SORM ownership and type checker
bud test [dir]          # run .wyz tests (default: wyz_tests)
bud help ERRXXXX        # look up documentation for an error code
```

You can also invoke the compiler directly:

```sh
wyzer <file.wyz>          # print the syntax tree (AST)
wyzer --tokens <file.wyz> # print the lexer tokens
wyzer check <file.wyz>    # run the checker
wyzer run <file.wyz>      # check and run
```
