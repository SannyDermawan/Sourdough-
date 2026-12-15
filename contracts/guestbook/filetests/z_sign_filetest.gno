// PKGPATH: gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/guestbook/filetests/z_sign_filetest

// A signed message shows up on the page, with its Markdown escaped.
package z_sign_filetest

import (
	"testing"

	"gno.land/p/nt/testutils/v0"
	"gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/guestbook"
)

func main(cur realm) {
	testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("alice")))
	guestbook.Sign(cross(cur), "Hello from the *oven*")
	println(guestbook.Render(""))
}

// Output:
// # Guestbook
//
// Messages: 1. [Sign the guestbook](/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/guestbook$help&func=Sign)
//
// Hello from the \*oven\*
//
// *g1v9kxjc...40gh, block 123*
//
//
//
// ---
//
// Copy this app with Sourdough: `npx github:SannyDermawan/Sourdough- new guestbook my-guestbook`
