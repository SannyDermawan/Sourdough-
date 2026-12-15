// PKGPATH: gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/poll/filetests/z_results_filetest

// The poll page lists every option with its votes.
package z_results_filetest

import (
	"testing"

	"gno.land/p/nt/testutils/v0"
	"gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/poll"
)

func main(cur realm) {
	testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("alice")))
	id := poll.Create(cross(cur), "Rye or spelt?", "Rye|Spelt", 10)
	poll.Vote(cross(cur), id, 1)
	println(poll.Render("poll/1"))
}

// Output:
// # Rye or spelt?
//
// 1 vote. Open until block 133.
//
// - Rye: 0
// - Spelt: 1
//
// Asked by g1v9kxjc...40gh at block 123. [All polls](/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/poll)
