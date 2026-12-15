// PKGPATH: gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/guestbook/filetests/z_remove_other_filetest

// Only the author can remove a message.
package z_remove_other_filetest

import (
	"testing"

	"gno.land/p/nt/testutils/v0"
	"gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/guestbook"
)

func main(cur realm) {
	testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("alice")))
	id := guestbook.Sign(cross(cur), "mine")
	testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("bob")))
	guestbook.Remove(cross(cur), id)
}

// Error:
// only the author can remove this message
