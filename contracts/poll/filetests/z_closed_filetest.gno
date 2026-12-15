// PKGPATH: gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/poll/filetests/z_closed_filetest

// Nobody can vote once the closing block is reached.
package z_closed_filetest

import (
	"testing"

	"gno.land/p/nt/testutils/v0"
	"gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/poll"
)

func main(cur realm) {
	testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("alice")))
	id := poll.Create(cross(cur), "Rye or spelt?", "Rye|Spelt", 10)
	poll.Vote(cross(cur), id, 0)
	testing.SkipHeights(10)
	testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("bob")))
	poll.Vote(cross(cur), id, 1)
}

// Error:
// this poll is closed
